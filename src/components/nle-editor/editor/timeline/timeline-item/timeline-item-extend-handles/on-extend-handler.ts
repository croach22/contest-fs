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
  update: (timeInSeconds: number) => void;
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

const rebaseTimelineStartToZero = (
  state: EditorState,
  trackIndexes: number[],
): EditorState => {
  if (trackIndexes.length === 0) {
    return state;
  }

  let updatedState = state;
  for (const trackIndex of trackIndexes) {
    const track = updatedState.undoableState.tracks[trackIndex];
    if (!track) {
      continue;
    }

    const itemsOnTrack = track.items;
    if (itemsOnTrack.length === 0) {
      continue;
    }

    let minFrom = Infinity;
    for (const itemId of itemsOnTrack) {
      const item = updatedState.undoableState.items[itemId];
      if (!item) {
        continue;
      }
      if (item.from < minFrom) {
        minFrom = item.from;
      }
    }

    if (!Number.isFinite(minFrom) || minFrom >= 0) {
      continue;
    }

    updatedState = shiftItemsByDelta({
      state: updatedState,
      itemIds: itemsOnTrack,
      delta: -minFrom,
    });
  }

  return updatedState;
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

  const { newSelectedItems } = calculateSelectionAndDragState({
    clickedItem: items[extend.clickedItemId],
    currentSelectedItemIds: selectedItems,
    isMultiSelectMode: multiSelect,
  });

  setState({
    update: (state) => {
      let newState = setSelectedItems(state, newSelectedItems);

      for (const itemId of newSelectedItems) {
        const item = items[itemId];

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
          minFrom: minimumFrom,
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
      if (!trimmedItem || trimmedItem.type !== "video") {
        return;
      }
      const itemFps = fps === 0 ? 1 : fps;
      const trackIndex = getTrackIndexOfItem({
        itemId: extend.clickedItemId,
        tracks,
      });
      if (trackIndex < 0) {
        return;
      }

      const trackItemsSorted = tracks[trackIndex].items
        .slice()
        .sort((a, b) => items[a].from - items[b].from);
      const itemIndex = trackItemsSorted.findIndex(
        (id) => id === extend.clickedItemId,
      );
      if (itemIndex === -1) {
        return;
      }

      let simulatedItem: typeof trimmedItem = trimmedItem;

      if (extend.type === "left") {
        simulatedItem = extendLeft({
          prevItem: trimmedItem,
          trackItemsSorted,
          itemIndex,
          initialFrom: trimmedItem.from,
          fps,
          items,
          initialDurationInFrames: trimmedItem.durationInFrames,
          offsetInFrames,
          pixelsPerFrame,
          ignoreTrackBlocking: true,
        }) as typeof trimmedItem;
      } else {
        const asset = getAssetFromItem({
          item: trimmedItem,
          assets,
        });
        if (!asset || asset.type !== "video") {
          return;
        }

        simulatedItem = extendRight({
          prevItem: trimmedItem,
          trackItemsSorted,
          itemIndex,
          initialDurationInFrames: trimmedItem.durationInFrames,
          initialFrom: trimmedItem.from,
          asset,
          items,
          fps,
          offsetInFrames,
          pixelsPerFrame,
          visibleFrames,
          ignoreTrackBlocking: true,
        }) as typeof trimmedItem;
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
        previewCallbacks.update(previewTime);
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
        const affectedTrackIndexes = new Set<number>();
        for (const itemId of newSelectedItems) {
          const item = items[itemId];
          if (!item) {
            continue;
          }

          const stateItemsForComputation = workingItems;
          const previousItemState = stateItemsForComputation[itemId];

          const trackIndex = getTrackIndexOfItem({
            itemId,
            tracks,
          });
          if (trackIndex < 0) {
            continue;
          }
           affectedTrackIndexes.add(trackIndex);

          // it's better to not rely on the order of the items in the track items array
          // but ensure we're getting the previous item by sorting them by their `from` property
          // Avoid mutating the original array as it is part of state
          const trackItemsSorted = tracks[trackIndex].items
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

          if (extend.type === "left") {
            newState = changeItem(newState, item.id, (prevItem) => {
              return extendLeft({
                prevItem,
                trackItemsSorted,
                itemIndex,
                initialFrom: item.from,
                fps,
                items: stateItemsForComputation,
                initialDurationInFrames: item.durationInFrames,
                offsetInFrames,
                pixelsPerFrame,
                ignoreTrackBlocking: true,
              });
            });
            workingItems = newState.undoableState.items;

            if (itemId === extend.clickedItemId && previousItemState) {
              const updatedItem = workingItems[itemId];
              const startDelta = updatedItem.from - previousItemState.from;
              if (startDelta !== 0) {
                const itemsBefore = trackItemsSorted.slice(0, itemIndex);
                newState = shiftItemsByDelta({
                  state: newState,
                  itemIds: itemsBefore,
                  delta: startDelta,
                });
                workingItems = newState.undoableState.items;
              }
            }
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
                ignoreTrackBlocking: true,
              });
            });
            workingItems = newState.undoableState.items;

            if (itemId === extend.clickedItemId && previousItemState) {
              const updatedItem = workingItems[itemId];
              const durationDelta =
                updatedItem.durationInFrames -
                previousItemState.durationInFrames;
              if (durationDelta !== 0) {
                const itemsAfter = trackItemsSorted.slice(itemIndex + 1);
                newState = shiftItemsByDelta({
                  state: newState,
                  itemIds: itemsAfter,
                  delta: durationDelta,
                });
                workingItems = newState.undoableState.items;
              }
            }
          }

          newState = applySnapPoint({
            state: newState,
            snapPoint: snapPointToApply,
          });
          workingItems = newState.undoableState.items;
        }

        if (commitToUndoStack) {
          newState = rebaseTimelineStartToZero(
            newState,
            Array.from(affectedTrackIndexes),
          );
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
