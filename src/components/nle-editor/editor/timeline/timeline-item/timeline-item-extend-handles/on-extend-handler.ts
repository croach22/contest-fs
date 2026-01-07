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
  const dragOperationStartTime = performance.now()
  console.log(`[TRIM DRAG] 🎬 Starting drag operation at ${dragOperationStartTime.toFixed(2)}`)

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

  const setupStateStart = performance.now()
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
  const setupStateEnd = performance.now()
  console.log(`[TRIM DRAG] 🎯 Initial setup setState took ${(setupStateEnd - setupStateStart).toFixed(2)}ms`)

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

  // Performance tracking
  let totalPreviewTime = 0;
  let totalUpdateFunctionTime = 0;
  let totalRippleTime = 0;
  let actualPointerEventsProcessed = 0;
  let lastEventCompleteTime: number | null = null;
  let totalWaitTimeBetweenEvents = 0;
  let totalSetStateOverhead = 0;
  let pointerEventTimes: number[] = [];

  // Disable intermediate setState calls during drag
  // Only update state on pointer up (final commit)
  // This prevents blocking during the drag interaction
  const SKIP_INTERMEDIATE_SETSTATE = true;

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
    const eventStartTime = performance.now()
    
    // Track time between events (potential React render blocking)
    if (lastEventCompleteTime !== null) {
      const waitTime = eventStartTime - lastEventCompleteTime
      totalWaitTimeBetweenEvents += waitTime
      
      // This is the critical metric - time from finishing processing one event to starting the next
      if (waitTime > 20 && !commitToUndoStack) {
        console.log(`[TRIM] 🔴 Blocked for ${waitTime.toFixed(2)}ms before processing next event (React re-render?)`)
      }
    }
    
    if (commitToUndoStack) {
      console.log(`[TRIM] 💾 Final fromPointerEvent (commit to undo)`)
    }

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

    actualPointerEventsProcessed++;
    lastOffsetInFrames = offsetInFrames;

    const previewTrimStart = performance.now()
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
    const previewTrimEnd = performance.now()
    const previewTrimTime = previewTrimEnd - previewTrimStart
    totalPreviewTime += previewTrimTime
    if (commitToUndoStack || previewTrimTime > 10) {
      console.log(`[TRIM] previewTrim took ${previewTrimTime.toFixed(2)}ms`)
    }

    // Prepare the setState update function
    const setStateStart = performance.now()
    const beforeSetStateTime = performance.now()
    let updateFunctionStartTime = 0
    let updateFunctionEndTime = 0
    
    const performStateUpdate = () => {
      setState({
      update: (state) => {
        updateFunctionStartTime = performance.now()
        const updateStart = performance.now()
        let newState = state;
        let workingItems = state.undoableState.items;
        let needsRipple = false;

        if (commitToUndoStack) {
          console.log(`[TRIM] Processing ${newSelectedItems.length} selected items, total items in timeline: ${Object.keys(state.undoableState.items).length}`)
        }

        const loopStart = performance.now()
        let itemIterationCount = 0;
        for (const itemId of newSelectedItems) {
          const itemStart = performance.now()
          itemIterationCount++;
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
          const sortStart = performance.now()
          const trackItemsSorted = stateTracks[trackIndex].items
            .slice()
            .sort(
              (a, b) =>
                stateItemsForComputation[a].from -
                stateItemsForComputation[b].from,
            );
          const sortEnd = performance.now()
          const sortTime = sortEnd - sortStart
          if (commitToUndoStack && sortTime > 1) {
            console.log(`[TRIM]   Item ${itemIterationCount}: Sorting ${stateTracks[trackIndex].items.length} track items took ${sortTime.toFixed(2)}ms`)
          }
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

          const itemEnd = performance.now()
          const itemTime = itemEnd - itemStart
          if (commitToUndoStack && itemTime > 5) {
            console.log(`[TRIM]   Item ${itemIterationCount} total processing: ${itemTime.toFixed(2)}ms`)
          }
        }

        const loopEnd = performance.now()
        const loopTime = loopEnd - loopStart
        if (commitToUndoStack || loopTime > 10) {
          console.log(`[TRIM] Loop processing took ${loopTime.toFixed(2)}ms`)
        }

        // Apply ripple once after all items have been extended
        if (needsRipple) {
          const rippleStart = performance.now()
          newState = ripplePrimaryTrack({
            state: newState,
            shouldShiftNonPrimaryTracks: false,
          });
          const rippleEnd = performance.now()
          const rippleTime = rippleEnd - rippleStart
          totalRippleTime += rippleTime
          if (commitToUndoStack || rippleTime > 10) {
            console.log(`[TRIM] ripplePrimaryTrack took ${rippleTime.toFixed(2)}ms`)
          }
        }

        if (commitToUndoStack) {
          const rebaseStart = performance.now()
          newState = rebaseTimelineStartToZero(newState);
          const rebaseEnd = performance.now()
          console.log(`[TRIM] rebaseTimelineStartToZero took ${(rebaseEnd - rebaseStart).toFixed(2)}ms`)
        }

        const updateEnd = performance.now()
        updateFunctionEndTime = updateEnd
        const updateTime = updateEnd - updateStart
        totalUpdateFunctionTime += updateTime
        if (commitToUndoStack || updateTime > 10) {
          console.log(`[TRIM] Total update function took ${updateTime.toFixed(2)}ms`)
        }

        return newState;
      },
      commitToUndoStack,
    });

      const setStateEnd = performance.now()
      const setStateTime = setStateEnd - setStateStart
      const totalEventTime = setStateEnd - eventStartTime
      
      // Measure setState overhead (time in setState excluding the update function)
      const timeBeforeUpdateFunction = updateFunctionStartTime - beforeSetStateTime
      const timeAfterUpdateFunction = setStateEnd - updateFunctionEndTime
      const setStateOverhead = timeBeforeUpdateFunction + timeAfterUpdateFunction
      totalSetStateOverhead += setStateOverhead
      
      if (commitToUndoStack || totalEventTime > 10) {
        console.log(`[TRIM] setState overhead: ${setStateOverhead.toFixed(2)}ms (before: ${timeBeforeUpdateFunction.toFixed(2)}ms, after: ${timeAfterUpdateFunction.toFixed(2)}ms)`)
        console.log(`[TRIM] setState call took ${setStateTime.toFixed(2)}ms`)
        console.log(`[TRIM] Total fromPointerEvent took ${totalEventTime.toFixed(2)}ms`)
      }
      
      lastEventCompleteTime = setStateEnd;
    };

    // Skip intermediate setState calls during drag for maximum performance
    if (commitToUndoStack) {
      // Always execute final commit
      console.log(`[TRIM] ✅ Final commit setState`);
      performStateUpdate();
    } else if (!SKIP_INTERMEDIATE_SETSTATE) {
      // Only execute if skipping is disabled
      console.log(`[TRIM] ✅ Intermediate setState`);
      performStateUpdate();
    } else {
      // Skip intermediate updates completely - only commit on pointer up
      console.log(`[TRIM] ⏭️  Skipping intermediate setState (will commit on pointer up)`);
      
      // Still track as complete for timing calculations
      lastEventCompleteTime = performance.now();
    }
  };

  let hasStartedExtend = false;
  let lastPointerEvent: PointerEvent | null = null;
  let pointerMoveCount = 0;

  const onPointerMove = (pointerMoveEvent: PointerEvent) => {
    const pointerArrivalTime = performance.now()
    pointerEventTimes.push(pointerArrivalTime)
    pointerMoveCount++;
    lastPointerEvent = pointerMoveEvent;
    if (!hasStartedExtend) {
      if (!hasExceededMoveThreshold(startX, 0, pointerMoveEvent.clientX, 0)) {
        return; // wait until threshold exceeded
      }
      hasStartedExtend = true;
      console.log(`[TRIM DRAG] 🏃 Movement threshold exceeded, starting extend (after ${pointerMoveCount} move events)`)
    }
    
    // Log gap since last pointer event was received (not processed)
    if (pointerEventTimes.length > 1) {
      const gap = pointerArrivalTime - pointerEventTimes[pointerEventTimes.length - 2]
      if (gap > 50) {
        console.log(`[TRIM DRAG] ⚠️  Large gap between pointer events: ${gap.toFixed(2)}ms`)
      }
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
    const pointerUpTime = performance.now()
    const dragDuration = pointerUpTime - dragOperationStartTime
    
    console.log(`[TRIM DRAG] 🛑 Pointer up at ${pointerUpTime.toFixed(2)}`)
    console.log(`[TRIM DRAG] ⏱️  Drag duration (down to up): ${dragDuration.toFixed(2)}ms`)
    console.log(`[TRIM DRAG] 📊 Pointer events: ${pointerMoveCount} received, ${actualPointerEventsProcessed} processed (${((actualPointerEventsProcessed / pointerMoveCount) * 100).toFixed(1)}%)`)
    console.log(`[TRIM DRAG] `)
    console.log(`[TRIM DRAG] 🔍 WHERE IS THE TIME GOING?`)
    
    const avgPreviewTime = actualPointerEventsProcessed > 0 ? totalPreviewTime / actualPointerEventsProcessed : 0
    const avgUpdateTime = actualPointerEventsProcessed > 0 ? totalUpdateFunctionTime / actualPointerEventsProcessed : 0
    const avgSetStateOverhead = actualPointerEventsProcessed > 0 ? totalSetStateOverhead / actualPointerEventsProcessed : 0
    const avgWaitTime = actualPointerEventsProcessed > 1 ? totalWaitTimeBetweenEvents / (actualPointerEventsProcessed - 1) : 0
    
    console.log(`[TRIM DRAG] 📦 Preview time: ${totalPreviewTime.toFixed(0)}ms (${((totalPreviewTime / dragDuration) * 100).toFixed(1)}%) - avg ${avgPreviewTime.toFixed(1)}ms/event`)
    console.log(`[TRIM DRAG] 📦 Update function: ${totalUpdateFunctionTime.toFixed(0)}ms (${((totalUpdateFunctionTime / dragDuration) * 100).toFixed(1)}%) - avg ${avgUpdateTime.toFixed(1)}ms/event`)
    console.log(`[TRIM DRAG] 📦 setState overhead: ${totalSetStateOverhead.toFixed(0)}ms (${((totalSetStateOverhead / dragDuration) * 100).toFixed(1)}%) - avg ${avgSetStateOverhead.toFixed(1)}ms/event`)
    console.log(`[TRIM DRAG] 📦 Ripple time: ${totalRippleTime.toFixed(0)}ms (${((totalRippleTime / dragDuration) * 100).toFixed(1)}%)`)
    console.log(`[TRIM DRAG] ⏳ BLOCKED TIME (React re-renders): ${totalWaitTimeBetweenEvents.toFixed(0)}ms (${((totalWaitTimeBetweenEvents / dragDuration) * 100).toFixed(1)}%) - avg ${avgWaitTime.toFixed(1)}ms/gap`)
    console.log(`[TRIM DRAG]    ↳ This is time waiting between finishing one event and starting the next`)
    
    const accountedTime = totalPreviewTime + totalUpdateFunctionTime + totalSetStateOverhead + totalWaitTimeBetweenEvents
    const unaccountedTime = dragDuration - accountedTime
    console.log(`[TRIM DRAG] ❓ Unaccounted time: ${unaccountedTime.toFixed(2)}ms (${((unaccountedTime / dragDuration) * 100).toFixed(1)}%)`)
    
    // Analyze pointer event distribution
    if (pointerEventTimes.length > 1) {
      const gaps = []
      for (let i = 1; i < pointerEventTimes.length; i++) {
        gaps.push(pointerEventTimes[i] - pointerEventTimes[i - 1])
      }
      const avgGap = gaps.reduce((a, b) => a + b, 0) / gaps.length
      const maxGap = Math.max(...gaps)
      const gapsOver50ms = gaps.filter(g => g > 50).length
      console.log(`[TRIM DRAG] 🎯 Pointer event gaps: avg ${avgGap.toFixed(2)}ms, max ${maxGap.toFixed(2)}ms, ${gapsOver50ms} gaps >50ms`)
    }

    stopForcingSpecificCursor();
    
    const finalCommitStart = performance.now()
    if (hasStartedExtend) {
      fromPointerEvent(pointerUpEvent, true);
    }
    const finalCommitEnd = performance.now()
    const finalCommitTime = finalCommitEnd - finalCommitStart
    console.log(`[TRIM DRAG] 💾 Final commit took: ${finalCommitTime.toFixed(2)}ms`)

    const cleanupStateStart = performance.now()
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
    const cleanupStateEnd = performance.now()
    console.log(`[TRIM DRAG] 🧹 Cleanup setState took ${(cleanupStateEnd - cleanupStateStart).toFixed(2)}ms`)

    onDragEnd?.();
    previewCallbacks?.close();
    lastPreviewTime = null;
    lastPreviewFrame = null;

    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    timelineScrollContainerRef.current?.removeEventListener("scroll", onScroll);

    const pointerUpCompleteTime = performance.now()
    const pointerUpHandlerTime = pointerUpCompleteTime - pointerUpTime
    const totalBeforeRAF = pointerUpCompleteTime - dragOperationStartTime
    
    console.log(`[TRIM DRAG] ⚡ Pointer up handler complete: ${pointerUpHandlerTime.toFixed(2)}ms`)
    console.log(`[TRIM DRAG] 📈 Total time (down to up handler complete): ${totalBeforeRAF.toFixed(2)}ms`)

    // Track when React finishes rendering
    requestAnimationFrame(() => {
      const afterFirstRAF = performance.now()
      const timeToFirstRAF = afterFirstRAF - pointerUpCompleteTime
      
      console.log(`[TRIM DRAG] 🎨 First RAF (paint scheduled): +${timeToFirstRAF.toFixed(2)}ms from handler complete`)
      
      // Check after another frame to see if rendering continues
      requestAnimationFrame(() => {
        const afterSecondRAF = performance.now()
        const timeToSecondRAF = afterSecondRAF - afterFirstRAF
        const totalTime = afterSecondRAF - dragOperationStartTime
        
        console.log(`[TRIM DRAG] 🎨 Second RAF (render complete): +${timeToSecondRAF.toFixed(2)}ms`)
        console.log(`[TRIM DRAG] ✅ TOTAL DRAG OPERATION: ${totalTime.toFixed(2)}ms`)
        console.log(`[TRIM DRAG] `)
        console.log(`[TRIM DRAG] 📊 BREAKDOWN:`)
        console.log(`[TRIM DRAG]   - Drag interaction: ${dragDuration.toFixed(2)}ms (${((dragDuration / totalTime) * 100).toFixed(1)}%)`)
        console.log(`[TRIM DRAG]   - Final commit: ${finalCommitTime.toFixed(2)}ms (${((finalCommitTime / totalTime) * 100).toFixed(1)}%)`)
        console.log(`[TRIM DRAG]   - Cleanup: ${(cleanupStateEnd - cleanupStateStart).toFixed(2)}ms (${(((cleanupStateEnd - cleanupStateStart) / totalTime) * 100).toFixed(1)}%)`)
        console.log(`[TRIM DRAG]   - Waiting for render: ${(timeToFirstRAF + timeToSecondRAF).toFixed(2)}ms (${(((timeToFirstRAF + timeToSecondRAF) / totalTime) * 100).toFixed(1)}%)`)
        console.log(`[TRIM DRAG] ================================`)
      })
    })
  };

  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerUp);
  timelineScrollContainerRef.current?.addEventListener("scroll", onScroll);
};
