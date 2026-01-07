import type { PlayerRef } from "@remotion/player";
import {
  getAssetFromItem,
  getAssetMaxDurationInFramesFromItem,
} from "../../../assets/utils";
import { DEFAULT_TIMELINE_SNAPPING_THRESHOLD_PIXELS } from "../../../constants";
import { SetState } from "../../../context-provider";
import {
  forceSpecificCursor,
  stopForcingSpecificCursor,
} from "../../../force-specific-cursor";
import { getItemPlaybackRate } from "../../../items/get-item-playback-rate";
import { applySnapPoint } from "../../../state/actions/apply-snap-point";
import { changeItem } from "../../../state/actions/change-item";
import {
  extendLeft,
  extendLeftWithLockedStart,
  getMinimumFromWhenExtendingLeft,
  getMinimumFromWhenExtendingLeftBasedOnAsset,
} from "../../../state/actions/extend-left";
import { extendRight } from "../../../state/actions/extend-right";
import {
  markItemAsBeingTrimmed,
  unmarkItemAsBeingTrimmed,
} from "../../../state/actions/mark-item-as-being-trimmed";
import { setSelectedItems } from "../../../state/actions/set-selected-items";
import { EditorState } from "../../../state/types";
import { getCompositionDuration } from "../../../utils/get-composition-duration";
import { getVisibleFrames } from "../../../utils/get-visible-frames";
import {
  applyMagneticChangeForPrimaryClip,
  getMainTrackIndex,
  ripplePrimaryTrack,
} from "../../../utils/magnetic-timeline";
import { getOffsetOfTrack } from "../../../utils/position-utils";
import { timelineScrollContainerRef } from "../../../utils/restore-scroll-after-zoom";
import {
  calculateSelectionAndDragState,
  hasExceededMoveThreshold,
} from "../../../utils/selection-utils";
import { getTrackIndexOfItem } from "../../utils/get-track-index-of-item";
import {
  applySnapping,
  collectSnapPoints,
  SnapPoint,
} from "../../utils/snap-points";

type ExtendType =
  | {
      type: "left";
      clickedItemId: string;
    }
  | {
      type: "right";
      clickedItemId: string;
    };

export type TrimPreviewCallbacks = {
  update: (params: { assetTime: number; timelineFrame: number }) => void;
  close: () => void;
};

const shiftItemsByDelta = ({
  state,
  itemIds,
  delta,
}: {
  state: EditorState;
  itemIds: string[];
  delta: number;
}): EditorState => {
  if (delta === 0 || itemIds.length === 0) {
    return state;
  }

  let updatedState = state;

  for (const id of itemIds) {
    updatedState = changeItem(updatedState, id, (prevItem) => {
      const newFrom = prevItem.from + delta;

      if (newFrom === prevItem.from) {
        return prevItem;
      }

      return {
        ...prevItem,
        from: newFrom,
      };
    });
  }

  return updatedState;
};

const rebaseTimelineStartToZero = (state: EditorState): EditorState => {
  const entries = Object.entries(state.undoableState.items);
  if (entries.length === 0) {
    return state;
  }

  let minFrom = Infinity;
  for (const [, item] of entries) {
    if (item.from < minFrom) {
      minFrom = item.from;
    }
  }

  if (!Number.isFinite(minFrom) || minFrom === 0) {
    return state;
  }

  return shiftItemsByDelta({
    state,
    itemIds: entries.map(([itemId]) => itemId),
    delta: -minFrom,
  });
};

const shouldLockStartForLeftExtend = ({
  extendType,
  isPrimaryTrack,
  itemIndex,
  offsetInFrames,
  initialFrom,
  trackItemsSorted,
  items,
}: {
  extendType: ExtendType["type"];
  isPrimaryTrack: boolean;
  itemIndex: number;
  offsetInFrames: number;
  initialFrom: number;
  trackItemsSorted: string[];
  items: Record<string, { from: number; durationInFrames: number }>;
}): boolean => {
  if (
    extendType !== "left" ||
    !isPrimaryTrack ||
    itemIndex <= 0 ||
    offsetInFrames >= 0
  ) {
    return false;
  }

  const previousItemId = trackItemsSorted[itemIndex - 1];
  const previousItem = previousItemId ? items[previousItemId] : null;
  if (!previousItem) {
    return false;
  }

  const previousEnd = previousItem.from + previousItem.durationInFrames;
  const proposedFrom = initialFrom + offsetInFrames;
  return proposedFrom <= previousEnd;
};

export const onExtendHandler = ({
  pointerDownEvent,
  setState,
  timelineWidth,
  stateAsRef,
  extend,
  height,
  onDragEnd,
  previewCallbacks,
  playerRef,
}: {
  pointerDownEvent: React.PointerEvent<HTMLDivElement>;
  setState: SetState;
  timelineWidth: number;
  stateAsRef: React.RefObject<EditorState>;
  extend: ExtendType;
  height: number;
  onDragEnd: () => void;
  previewCallbacks?: TrimPreviewCallbacks;
  playerRef?: React.RefObject<PlayerRef | null>;
}) => {
  // Handle selection with multi-select support
  const multiSelect = pointerDownEvent.metaKey || pointerDownEvent.shiftKey;

  const currentState = stateAsRef.current;
  if (!currentState) {
    return;
  }

  const { undoableState, selectedItems } = currentState;
  const { tracks, items, fps, assets } = undoableState;
  const primaryTrackIndex = getMainTrackIndex(tracks);

  const { newSelectedItems } = calculateSelectionAndDragState({
    clickedItem: items[extend.clickedItemId],
    currentSelectedItemIds: selectedItems,
    isMultiSelectMode: multiSelect,
  });

  const setupStateStart = performance.now();
  setState({
    update: (state) => {
      let newState = setSelectedItems(state, newSelectedItems);

      for (const itemId of newSelectedItems) {
        const item = items[itemId];
        if (!item) {
          continue;
        }

        const playbackRate = getItemPlaybackRate(item);

        const maxDuration = getAssetMaxDurationInFramesFromItem({
          item,
          assets,
          fps: state.undoableState.fps,
          playbackRate,
        });
        const minimumFrom = getMinimumFromWhenExtendingLeftBasedOnAsset({
          prevItem: item,
          fps: state.undoableState.fps,
        });

        const trackIndex = getTrackIndexOfItem({
          itemId,
          tracks,
        });
        const trackItemsSorted =
          trackIndex >= 0
            ? tracks[trackIndex].items
                .slice()
                .sort((a, b) => items[a].from - items[b].from)
            : [];
        const itemIndex = trackItemsSorted.findIndex((id) => id === itemId);
        const shouldIgnoreTrackBlocking =
          trackIndex === primaryTrackIndex &&
          (extend.type === "right" ||
            (extend.type === "left" && itemIndex === 0));
        const minFrom =
          extend.type === "left" && itemIndex !== -1
            ? getMinimumFromWhenExtendingLeft({
                trackItemsSorted,
                items,
                itemIndex,
                fps: state.undoableState.fps,
                prevItem: item,
                ignoreTrackBlocking: shouldIgnoreTrackBlocking,
              })
            : minimumFrom;

        const top = getOffsetOfTrack({
          trackIndex,
          tracks,
          items,
        });

        newState = markItemAsBeingTrimmed({
          state: newState,
          itemId,
          side: extend.type === "left" ? "left" : "right",
          maxDurationInFrames: maxDuration,
          minFrom: minFrom,
          trackIndex,
          top,
          height,
        });
      }

      return newState;
    },
    commitToUndoStack: false,
  });

  forceSpecificCursor(extend.type === "left" ? "e-resize" : "w-resize");

  const startX = pointerDownEvent.clientX;

  const initialScrollLeft = timelineScrollContainerRef.current?.scrollLeft ?? 0;

  const compositionDurationInFrames = getCompositionDuration(
    Object.values(items),
  );

  const visibleFrames = getVisibleFrames({
    fps: fps,
    totalDurationInFrames: compositionDurationInFrames,
  });

  let lastOffsetInFrames = 0;
  let lastPreviewTime: number | null = null;
  let lastPreviewFrame: number | null = null;

  // Precompute snap points for this trim gesture
  const snapPoints = collectSnapPoints({
    tracks,
    items,
    excludeItemIds: newSelectedItems,
  });

  const fromPointerEvent = (
    pointerEvent: PointerEvent,
    commitToUndoStack: boolean,
  ) => {
    // Account for timeline container scroll changes during dragging
    const currentScrollLeft =
      timelineScrollContainerRef.current?.scrollLeft ?? 0;
    const scrollDelta = currentScrollLeft - initialScrollLeft;

    const offsetX = pointerEvent.clientX - startX + scrollDelta;
    let offsetInFrames = Math.round((offsetX / timelineWidth) * visibleFrames);
    const pixelsPerFrame = timelineWidth / visibleFrames;

    // Apply snapping if enabled
    const currentState = stateAsRef.current;
    let snapPointToApply: SnapPoint | null = null;

    if (
      currentState &&
      currentState.isSnappingEnabled === true &&
      newSelectedItems.length > 0
    ) {
      // Get the item being trimmed
      const trimmedItem = items[extend.clickedItemId];
      if (trimmedItem) {
        // Calculate what the new duration would be after this offset
        let wouldBeValidTrim = true;
        let newDurationAfterOffset: number;

        if (extend.type === "left") {
          // For left trim, duration changes inversely with offset
          newDurationAfterOffset =
            trimmedItem.durationInFrames - offsetInFrames;
        } else {
          // For right trim, duration changes directly with offset
          newDurationAfterOffset =
            trimmedItem.durationInFrames + offsetInFrames;
        }

        // Check if the trim would result in a valid duration (minimum 1 frame)
        if (newDurationAfterOffset < 1) {
          wouldBeValidTrim = false;
        }

        // Only apply snapping if the trim operation would be valid
        if (wouldBeValidTrim) {
          // Calculate target position based on trim side
          let targetFrame: number;
          if (extend.type === "left") {
            // For left trim, we're adjusting the start position
            targetFrame = trimmedItem.from + offsetInFrames;
          } else {
            // For right trim, we're adjusting the end position
            targetFrame =
              trimmedItem.from + trimmedItem.durationInFrames + offsetInFrames;
          }

          // Apply snapping
          const { snappedFrame, activeSnapPoint } = applySnapping({
            targetFrame,
            snapPoints: snapPoints,
            pixelThreshold: DEFAULT_TIMELINE_SNAPPING_THRESHOLD_PIXELS,
            timelineWidth,
            visibleFrames,
            isSnappingEnabled: currentState.isSnappingEnabled,
          });
          if (!commitToUndoStack) {
            snapPointToApply = activeSnapPoint;
          }

          // Adjust offset based on snapping
          if (extend.type === "left") {
            offsetInFrames = snappedFrame - trimmedItem.from;
          } else {
            offsetInFrames =
              snappedFrame - (trimmedItem.from + trimmedItem.durationInFrames);
          }
        }
      }
    }
    if (offsetInFrames === lastOffsetInFrames && !commitToUndoStack) {
      return;
    }

    lastOffsetInFrames = offsetInFrames;

    const previewTrim = () => {
      if (!previewCallbacks) {
        return;
      }

      const trimmedItem = items[extend.clickedItemId];
      const previewState = stateAsRef.current;
      const previewItems = previewState?.undoableState.items ?? items;
      const previewTracks = previewState?.undoableState.tracks ?? tracks;
      const currentItem = previewItems[extend.clickedItemId] ?? trimmedItem;

      if (!trimmedItem || !currentItem || currentItem.type !== "video") {
        return;
      }
      const itemFps = fps === 0 ? 1 : fps;
      const trackIndex = getTrackIndexOfItem({
        itemId: extend.clickedItemId,
        tracks: previewTracks,
      });
      if (trackIndex < 0) {
        return;
      }

      const trackItemsSorted = previewTracks[trackIndex].items
        .slice()
        .sort((a, b) => previewItems[a].from - previewItems[b].from);
      const itemIndex = trackItemsSorted.findIndex(
        (id) => id === extend.clickedItemId,
      );
      if (itemIndex === -1) {
        return;
      }

      const isPrimaryTrack = trackIndex === getMainTrackIndex(previewTracks);
      const shouldIgnoreTrackBlocking =
        isPrimaryTrack &&
        (extend.type === "right" ||
          (extend.type === "left" && itemIndex === 0));
      const previousItemId =
        itemIndex > 0 ? trackItemsSorted[itemIndex - 1] : null;
      const previousItem = previousItemId ? previewItems[previousItemId] : null;
      const lockedFrom = previousItem
        ? Math.min(
            trimmedItem.from,
            previousItem.from + previousItem.durationInFrames,
          )
        : trimmedItem.from;
      const shouldLockStart = shouldLockStartForLeftExtend({
        extendType: extend.type,
        isPrimaryTrack,
        itemIndex,
        offsetInFrames,
        initialFrom: trimmedItem.from,
        trackItemsSorted,
        items: previewItems,
      });

      let simulatedItem: typeof currentItem = currentItem;

      if (extend.type === "left") {
        simulatedItem = shouldLockStart
          ? (extendLeftWithLockedStart({
              prevItem: currentItem,
              fps,
              initialDurationInFrames: trimmedItem.durationInFrames,
              offsetInFrames,
              pixelsPerFrame,
              lockedFrom,
            }) as typeof currentItem)
          : (extendLeft({
              prevItem: currentItem,
              trackItemsSorted,
              itemIndex,
              initialFrom: trimmedItem.from,
              fps,
              items: previewItems,
              initialDurationInFrames: trimmedItem.durationInFrames,
              offsetInFrames,
              pixelsPerFrame,
              ignoreTrackBlocking: shouldIgnoreTrackBlocking,
            }) as typeof currentItem);
      } else {
        const asset = getAssetFromItem({
          item: currentItem,
          assets,
        });
        if (!asset || asset.type !== "video") {
          return;
        }

        simulatedItem = extendRight({
          prevItem: currentItem,
          trackItemsSorted,
          itemIndex,
          initialDurationInFrames: trimmedItem.durationInFrames,
          initialFrom: trimmedItem.from,
          asset,
          items: previewItems,
          fps,
          offsetInFrames,
          pixelsPerFrame,
          visibleFrames,
          ignoreTrackBlocking: shouldIgnoreTrackBlocking,
        }) as typeof currentItem;
      }

      const targetFrame =
        extend.type === "left"
          ? simulatedItem.from
          : simulatedItem.from + simulatedItem.durationInFrames - 1;

      if (!Number.isFinite(targetFrame)) {
        return;
      }

      if (previewCallbacks) {
        const previewTime =
          extend.type === "left"
            ? simulatedItem.videoStartFromInSeconds
            : simulatedItem.videoStartFromInSeconds +
              simulatedItem.durationInFrames / itemFps;

        if (!Number.isFinite(previewTime)) {
          return;
        }

        if (!commitToUndoStack && lastPreviewTime === previewTime) {
          return;
        }

        lastPreviewTime = previewTime;
        previewCallbacks.update({
          assetTime: previewTime,
          timelineFrame: targetFrame,
        });
        return;
      }

      const player = playerRef?.current;
      if (!player) {
        return;
      }

      const roundedFrame = Math.max(0, Math.round(targetFrame));

      if (!commitToUndoStack && lastPreviewFrame === roundedFrame) {
        return;
      }

      lastPreviewFrame = roundedFrame;
      player.seekTo(roundedFrame);
    };

    previewTrim();

    setState({
      update: (state) => {
        let newState = state;
        let workingItems = state.undoableState.items;
        let needsRipple = false;

        for (const itemId of newSelectedItems) {
          const item = items[itemId];
          if (!item) {
            continue;
          }

          const stateItemsForComputation = workingItems;
          const previousItemState = stateItemsForComputation[itemId];

          const stateTracks = newState.undoableState.tracks;
          const trackIndex = getTrackIndexOfItem({
            itemId,
            tracks: stateTracks,
          });
          if (trackIndex < 0) {
            continue;
          }

          // it's better to not rely on the order of the items in the track items array
          // but ensure we're getting the previous item by sorting them by their `from` property
          // Avoid mutating the original array as it is part of state
          const trackItemsSorted = stateTracks[trackIndex].items
            .slice()
            .sort(
              (a, b) =>
                stateItemsForComputation[a].from -
                stateItemsForComputation[b].from,
            );
          const itemIndex = trackItemsSorted.findIndex(
            (trackItem) => trackItem === item.id,
          );
          if (itemIndex === -1) {
            continue;
          }

          const isPrimaryTrack = trackIndex === getMainTrackIndex(stateTracks);
          const shouldIgnoreTrackBlocking =
            isPrimaryTrack &&
            (extend.type === "right" ||
              (extend.type === "left" && itemIndex === 0));
          const previousItemId =
            itemIndex > 0 ? trackItemsSorted[itemIndex - 1] : null;
          const previousItem = previousItemId
            ? stateItemsForComputation[previousItemId]
            : null;
          const lockedFrom = previousItem
            ? Math.min(
                item.from,
                previousItem.from + previousItem.durationInFrames,
              )
            : item.from;
          const shouldLockStart = shouldLockStartForLeftExtend({
            extendType: extend.type,
            isPrimaryTrack,
            itemIndex,
            offsetInFrames,
            initialFrom: item.from,
            trackItemsSorted,
            items: stateItemsForComputation,
          });

          if (extend.type === "left") {
            newState = changeItem(newState, item.id, (prevItem) => {
              return shouldLockStart
                ? extendLeftWithLockedStart({
                    prevItem,
                    fps,
                    initialDurationInFrames: item.durationInFrames,
                    offsetInFrames,
                    pixelsPerFrame,
                    lockedFrom,
                  })
                : extendLeft({
                    prevItem,
                    trackItemsSorted,
                    itemIndex,
                    initialFrom: item.from,
                    fps,
                    items: stateItemsForComputation,
                    initialDurationInFrames: item.durationInFrames,
                    offsetInFrames,
                    pixelsPerFrame,
                    ignoreTrackBlocking: shouldIgnoreTrackBlocking,
                  });
            });
            workingItems = newState.undoableState.items;
          }
          if (extend.type === "right") {
            newState = changeItem(newState, item.id, (prevItem) => {
              return extendRight({
                initialDurationInFrames: item.durationInFrames,
                initialFrom: item.from,
                prevItem,
                trackItemsSorted,
                itemIndex,
                asset: getAssetFromItem({ item, assets }),
                items: stateItemsForComputation,
                fps,
                offsetInFrames,
                pixelsPerFrame,
                visibleFrames,
                ignoreTrackBlocking: shouldIgnoreTrackBlocking,
              });
            });
            workingItems = newState.undoableState.items;
          }

          const updatedItem = newState.undoableState.items[itemId];
          const shouldRipplePrimary =
            isPrimaryTrack && (extend.type === "right" || shouldLockStart);
          if (previousItemState && updatedItem && shouldRipplePrimary) {
            newState = applyMagneticChangeForPrimaryClip({
              state: newState,
              previousItem: previousItemState,
              updatedItem,
              trackIndex,
              shouldShiftNonPrimaryTracks: true,
            });
            workingItems = newState.undoableState.items;
          }

          newState = applySnapPoint({
            state: newState,
            snapPoint: snapPointToApply,
          });
          workingItems = newState.undoableState.items;

          if (shouldRipplePrimary) {
            needsRipple = true;
          }
        }

        // Apply ripple once after all items have been extended
        if (needsRipple) {
          newState = ripplePrimaryTrack({
            state: newState,
            shouldShiftNonPrimaryTracks: false,
          });
        }

        if (commitToUndoStack) {
          newState = rebaseTimelineStartToZero(newState);
        }

        return newState;
      },
      commitToUndoStack,
    });
  };

  let hasStartedExtend = false;
  let lastPointerEvent: PointerEvent | null = null;

  const onPointerMove = (pointerMoveEvent: PointerEvent) => {
    lastPointerEvent = pointerMoveEvent;
    if (!hasStartedExtend) {
      if (!hasExceededMoveThreshold(startX, 0, pointerMoveEvent.clientX, 0)) {
        return; // wait until threshold exceeded
      }
      hasStartedExtend = true;
    }

    fromPointerEvent(pointerMoveEvent, false);
  };

  // account for `useTimelineContainerAutoScroll`
  const onScroll = () => {
    if (hasStartedExtend && lastPointerEvent) {
      fromPointerEvent(lastPointerEvent, false);
    }
  };

  const onPointerUp = (pointerUpEvent: PointerEvent) => {
    stopForcingSpecificCursor();

    if (hasStartedExtend) {
      fromPointerEvent(pointerUpEvent, true);
    }

    setState({
      update: (state) => {
        let newState = state;

        for (const itemId of newSelectedItems) {
          newState = unmarkItemAsBeingTrimmed({
            state: newState,
            itemId,
          });
        }

        newState = applySnapPoint({
          state: newState,
          snapPoint: null,
        });

        return newState;
      },
      commitToUndoStack: false,
    });

    onDragEnd?.();
    previewCallbacks?.close();
    lastPreviewTime = null;
    lastPreviewFrame = null;

    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    timelineScrollContainerRef.current?.removeEventListener("scroll", onScroll);
  };

  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  timelineScrollContainerRef.current?.addEventListener("scroll", onScroll);
};
