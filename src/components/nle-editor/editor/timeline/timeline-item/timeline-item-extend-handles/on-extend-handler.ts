import { PlayerRef } from "@remotion/player";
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
import { EditorStarterItem } from "../../../items/item-type";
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
import { updateItemTimings } from "../../../state/actions/update-item-timings";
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

const computeMaxShiftLeft = ({
  trackItemsSorted,
  itemIndex,
  liveItems,
  currentItem,
}: {
  trackItemsSorted: string[];
  itemIndex: number;
  liveItems: Record<string, EditorStarterItem>;
  currentItem: EditorStarterItem;
}) => {
  if (itemIndex <= 0) {
    return Math.max(0, currentItem.from);
  }

  let minStart = currentItem.from;

  for (let idx = 0; idx < itemIndex; idx++) {
    const itemId = trackItemsSorted[idx];
    const item = liveItems[itemId];
    if (!item) {
      continue;
    }
    minStart = Math.min(minStart, item.from);
  }

  return Math.max(0, minStart);
};

const shiftFollowingItems = ({
  state,
  trackItemsSorted,
  startingIndex,
  delta,
}: {
  state: EditorState;
  trackItemsSorted: string[];
  startingIndex: number;
  delta: number;
}): EditorState => {
  if (delta <= 0) {
    return state;
  }

  let updatedState = state;

  for (let idx = startingIndex + 1; idx < trackItemsSorted.length; idx++) {
    const itemId = trackItemsSorted[idx];
    updatedState = changeItem(updatedState, itemId, (prevItem) => {
      return updateItemTimings({
        item: prevItem,
        newDurationInFrames: prevItem.durationInFrames,
        newFrom: prevItem.from + delta,
      });
    });
  }

  return updatedState;
};

const shiftPrecedingItems = ({
  state,
  trackItemsSorted,
  startingIndex,
  delta,
}: {
  state: EditorState;
  trackItemsSorted: string[];
  startingIndex: number;
  delta: number;
}): EditorState => {
  if (delta <= 0) {
    return state;
  }

  let updatedState = state;

  for (let idx = 0; idx < startingIndex; idx++) {
    const itemId = trackItemsSorted[idx];
    updatedState = changeItem(updatedState, itemId, (prevItem) => {
      return updateItemTimings({
        item: prevItem,
        newDurationInFrames: prevItem.durationInFrames,
        newFrom: Math.max(0, prevItem.from - delta),
      });
    });
  }

  return updatedState;
};

type ExtendType =
  | {
      type: "left";
      clickedItemId: string;
    }
  | {
      type: "right";
      clickedItemId: string;
    };

export const onExtendHandler = ({
  pointerDownEvent,
  setState,
  timelineWidth,
  stateAsRef,
  extend,
  height,
  onDragEnd,
  playerRef,
}: {
  pointerDownEvent: React.PointerEvent<HTMLDivElement>;
  setState: SetState;
  timelineWidth: number;
  stateAsRef: React.RefObject<EditorState>;
  extend: ExtendType;
  height: number;
  onDragEnd: () => void;
  playerRef?: React.RefObject<PlayerRef | null> | null;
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

  const fromPointerEvent = (
    pointerEvent: PointerEvent,
    commitToUndoStack: boolean,
  ) => {
    const currentScrollLeft =
      timelineScrollContainerRef.current?.scrollLeft ?? 0;
    const scrollDelta = currentScrollLeft - initialScrollLeft;

    const offsetX = pointerEvent.clientX - startX + scrollDelta;
    let offsetInFrames = Math.round((offsetX / timelineWidth) * visibleFrames);
    const pixelsPerFrame = timelineWidth / visibleFrames;

    const currentSnapshot = stateAsRef.current;
    const liveUndoableState = currentSnapshot?.undoableState ?? undoableState;
    const liveItems = liveUndoableState.items;
    const liveTracks = liveUndoableState.tracks;
    const isSnappingEnabled = currentSnapshot?.isSnappingEnabled === true;

    const trimmedItem =
      liveItems[extend.clickedItemId] ?? items[extend.clickedItemId];

    if (!trimmedItem) {
      return;
    }

    const trackIndex = getTrackIndexOfItem({
      itemId: extend.clickedItemId,
      tracks: liveTracks,
    });

    const trackItemsSortedLive =
      trackIndex >= 0
        ? liveTracks[trackIndex].items
            .slice()
            .sort(
              (a, b) =>
                (liveItems[a]?.from ?? items[a].from) -
                (liveItems[b]?.from ?? items[b].from),
            )
        : [];

    if (
      isSnappingEnabled &&
      extend.type === "left" &&
      offsetInFrames < 0 &&
      trackIndex >= 0
    ) {
      const itemIndexInTrack = trackItemsSortedLive.findIndex(
        (id) => id === extend.clickedItemId,
      );
      if (itemIndexInTrack !== -1) {
        const maxShiftLeft = computeMaxShiftLeft({
          trackItemsSorted: trackItemsSortedLive,
          itemIndex: itemIndexInTrack,
          liveItems,
          currentItem: trimmedItem,
        });
        offsetInFrames = Math.max(offsetInFrames, -maxShiftLeft);
      }
    }

    let snapPointToApply: SnapPoint | null = null;

    if (isSnappingEnabled && newSelectedItems.length > 0) {
      const snapPoints = collectSnapPoints({
        tracks: liveTracks,
        items: liveItems,
        excludeItemIds: newSelectedItems,
      });

      let wouldBeValidTrim = true;
      let newDurationAfterOffset: number;
      let newFromAfterOffset: number;

      const allowOverlap =
        isSnappingEnabled && extend.clickedItemId === trimmedItem.id;

      if (extend.type === "left") {
        newDurationAfterOffset = trimmedItem.durationInFrames - offsetInFrames;
        newFromAfterOffset = trimmedItem.from + offsetInFrames;

        if (!allowOverlap && trackIndex >= 0) {
          const itemIndex = trackItemsSortedLive.findIndex(
            (id) => id === extend.clickedItemId,
          );
          const previousItemId =
            itemIndex > 0 ? trackItemsSortedLive[itemIndex - 1] : null;

          if (previousItemId) {
            const previousItem =
              liveItems[previousItemId] ?? items[previousItemId];
            if (previousItem) {
              const previousItemEnd =
                previousItem.from + previousItem.durationInFrames;
              if (newFromAfterOffset < previousItemEnd) {
                wouldBeValidTrim = false;
              }
            }
          }
        }

        if (newFromAfterOffset < 0) {
          wouldBeValidTrim = false;
        }
      } else {
        newDurationAfterOffset = trimmedItem.durationInFrames + offsetInFrames;
        newFromAfterOffset = trimmedItem.from;

        if (!allowOverlap && trackIndex >= 0) {
          const itemIndex = trackItemsSortedLive.findIndex(
            (id) => id === extend.clickedItemId,
          );
          const nextItemId =
            itemIndex >= 0 && itemIndex < trackItemsSortedLive.length - 1
              ? trackItemsSortedLive[itemIndex + 1]
              : null;

          if (nextItemId) {
            const nextItem = liveItems[nextItemId] ?? items[nextItemId];
            if (nextItem) {
              const nextItemStart = nextItem.from;
              const newEnd = trimmedItem.from + newDurationAfterOffset;
              if (newEnd > nextItemStart) {
                wouldBeValidTrim = false;
              }
            }
          }
        }
      }

      if (newDurationAfterOffset < 1) {
        wouldBeValidTrim = false;
      }

      if (wouldBeValidTrim) {
        const targetFrame =
          extend.type === "left"
            ? trimmedItem.from + offsetInFrames
            : trimmedItem.from +
              trimmedItem.durationInFrames +
              offsetInFrames;

        const { snappedFrame, activeSnapPoint } = applySnapping({
          targetFrame,
          snapPoints,
          pixelThreshold: DEFAULT_TIMELINE_SNAPPING_THRESHOLD_PIXELS,
          timelineWidth,
          visibleFrames,
          isSnappingEnabled,
        });
        if (!commitToUndoStack) {
          snapPointToApply = activeSnapPoint;
        }

        if (extend.type === "left") {
          offsetInFrames = snappedFrame - trimmedItem.from;
        } else {
          offsetInFrames =
            snappedFrame -
            (trimmedItem.from + trimmedItem.durationInFrames);
        }
      }
    }

    if (offsetInFrames === lastOffsetInFrames && !commitToUndoStack) {
      return;
    }

    lastOffsetInFrames = offsetInFrames;

    if (playerRef?.current) {
      const handleFrame =
        extend.type === "left"
          ? trimmedItem.from + offsetInFrames
          : trimmedItem.from +
            trimmedItem.durationInFrames +
            offsetInFrames;
      const clampedFrame = Math.max(0, Math.round(handleFrame));
      playerRef.current.seekTo(clampedFrame);
    }

    setState({
      update: (state) => {
        let newState = state;
        const stateFps = state.undoableState.fps;
        const isMagnetic = state.isSnappingEnabled;

        for (const itemId of newSelectedItems) {
          const stateItems = newState.undoableState.items;
          const stateTracks = newState.undoableState.tracks;
          const currentItem = stateItems[itemId];
          if (!currentItem) {
            continue;
          }

          const currentTrackIndex = getTrackIndexOfItem({
            itemId,
            tracks: stateTracks,
          });
          if (currentTrackIndex < 0) {
            continue;
          }

          const trackItemsSorted = stateTracks[currentTrackIndex].items
            .slice()
            .sort(
              (a, b) => stateItems[a].from - stateItems[b].from,
            );
          const itemIndexInTrack = trackItemsSorted.findIndex(
            (trackItem) => trackItem === itemId,
          );

          if (itemIndexInTrack === -1) {
            continue;
          }

          const allowOverlap = isMagnetic && itemId === extend.clickedItemId;

          if (extend.type === "left") {
            const previousFrom = currentItem.from;
            const previousDuration = currentItem.durationInFrames;

            newState = changeItem(newState, itemId, (prevItem) => {
              return extendLeft({
                prevItem,
                trackItemsSorted,
                itemIndex: itemIndexInTrack,
                initialFrom: previousFrom,
                fps: stateFps,
                items: stateItems,
                initialDurationInFrames: previousDuration,
                offsetInFrames,
                pixelsPerFrame,
                allowOverlapWithPrevious: allowOverlap,
              });
            });

            if (allowOverlap) {
              const updatedItem = newState.undoableState.items[itemId];
              if (updatedItem) {
                const delta = previousFrom - updatedItem.from;
                if (delta > 0) {
                  newState = shiftPrecedingItems({
                    state: newState,
                    trackItemsSorted,
                    startingIndex: itemIndexInTrack,
                    delta,
                  });
                }
              }
            }
          } else {
            const previousDuration = currentItem.durationInFrames;
            const previousFrom = currentItem.from;

            newState = changeItem(newState, itemId, (prevItem) => {
              return extendRight({
                initialDurationInFrames: previousDuration,
                initialFrom: previousFrom,
                prevItem,
                trackItemsSorted,
                itemIndex: itemIndexInTrack,
                asset: getAssetFromItem({ item: prevItem, assets }),
                items: stateItems,
                fps: stateFps,
                offsetInFrames,
                pixelsPerFrame,
                allowOverlapWithNext: allowOverlap,
              });
            });

            if (allowOverlap) {
              const updatedItem = newState.undoableState.items[itemId];
              if (updatedItem) {
                const delta =
                  updatedItem.durationInFrames - previousDuration;
                if (delta > 0) {
                  newState = shiftFollowingItems({
                    state: newState,
                    trackItemsSorted,
                    startingIndex: itemIndexInTrack,
                    delta,
                  });
                }
              }
            }
          }

          newState = applySnapPoint({
            state: newState,
            snapPoint: snapPointToApply,
          });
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

    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    timelineScrollContainerRef.current?.removeEventListener("scroll", onScroll);
  };

  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  timelineScrollContainerRef.current?.addEventListener("scroll", onScroll);
};
