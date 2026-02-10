import { useCallback, useRef } from "react";
import { useDragOverlay } from "../../../drag-overlay-provider";
import {
  forceSpecificCursor,
  stopForcingSpecificCursor,
} from "../../../force-specific-cursor";
import { EditorStarterItem } from "../../../items/item-type";
import { applySnapPoint } from "../../../state/actions/apply-snap-point";
import {
  markMultipleAsDraggingInTimeline,
  unmarkMultipleAsDraggingInTimeline,
} from "../../../state/actions/make-as-dragging-in-timeline";
import { EditorState, TrackType } from "../../../state/types";
import { getCompositionDuration } from "../../../utils/get-composition-duration";
import { getVisibleFrames } from "../../../utils/get-visible-frames";
import { isLeftClick } from "../../../utils/is-left-click";
import { applyMagneticReorder } from "../../../utils/magnetic-timeline";
import { TIMELINE_HORIZONTAL_PADDING } from "../../../constants";
import {
  timelineScrollContainerRef,
  timelineScrollableContainerRef,
} from "../../../utils/restore-scroll-after-zoom";
import {
  adjustSelectionAfterClick,
  calculateSelectionAndDragState,
  hasExceededMoveThreshold,
} from "../../../utils/selection-utils";
import {
  useCurrentStateAsRef,
  useFps,
  useWriteContext,
} from "../../../utils/use-context";
import {
  DragPreviewState,
  PreviewPosition,
  useDragPreviewSetter,
} from "../../drag-preview-provider";
import type { SnapPoint } from "../snap-points";
import { collectSnapPoints } from "../snap-points";
import { useTimelineSize } from "../use-timeline-size";
import { applyNewPositionsToState } from "./apply-new-positions-to-state";
import { calculateNewItemPositions } from "./calculate-new-item-positions";

type DragOffsets = {
  offsetX: number;
  offsetY: number;
};

const cleanupDragEvent = ({
  pointerUpEvent,
  startX,
  startY,
  initialScrollLeft,
  initialScrollTop,
  stopDragOverlay,
}: {
  pointerUpEvent: PointerEvent;
  startX: number;
  startY: number;
  initialScrollLeft: number;
  initialScrollTop: number;
  stopDragOverlay: () => void;
}): DragOffsets => {
  stopDragOverlay();

  const finalScrollLeft = timelineScrollContainerRef.current?.scrollLeft ?? 0;
  const finalScrollTop = timelineScrollContainerRef.current?.scrollTop ?? 0;
  const scrollDifferenceX = finalScrollLeft - initialScrollLeft;
  const scrollDifferenceY = finalScrollTop - initialScrollTop;

  const offsetX = pointerUpEvent.clientX - startX + scrollDifferenceX;
  const offsetY = pointerUpEvent.clientY - startY + scrollDifferenceY;

  return { offsetX, offsetY };
};

const collectDraggedItemsData = ({
  tracks,
  items,
  itemsToDrag,
}: {
  tracks: TrackType[];
  items: Record<string, EditorStarterItem>;
  itemsToDrag: string[];
}): PreviewPosition[] => {
  const draggedItemsData: PreviewPosition[] = [];

  for (let i = 0; i < tracks.length; i++) {
    for (const trackItemId of tracks[i].items) {
      const trackItem = items[trackItemId];
      if (itemsToDrag.includes(trackItem.id)) {
        draggedItemsData.push({
          id: trackItem.id,
          from: trackItem.from,
          durationInFrames: trackItem.durationInFrames,
          trackIndex: i,
        });
      }
    }
  }

  return draggedItemsData;
};

export const useItemDrag = ({
  draggedItem,
}: {
  draggedItem: EditorStarterItem;
}) => {
  const { fps } = useFps();
  const { setState } = useWriteContext();
  const { timelineWidth } = useTimelineSize();
  const stateAsRef = useCurrentStateAsRef();

  if (timelineWidth === null) {
    throw new Error("Timeline width is null");
  }

  const setDragPreview = useDragPreviewSetter();
  const lastPreviewRef = useRef<DragPreviewState | null>(null);

  const {
    startDrag: startDragOverlay,
    updateCursorPosition,
    stopDrag: stopDragOverlay,
    setSnappedPositions,
  } = useDragOverlay();

  // Handle simple click (no drag) to potentially reduce selection.
  const onClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      const currentState = stateAsRef.current;
      if (!currentState) {
        return;
      }

      const selectedItems = currentState.selectedItems;

      const multiSelect = e.metaKey || e.shiftKey;
      const newSelection = adjustSelectionAfterClick({
        clickedItem: draggedItem,
        currentSelectedItemIds: selectedItems,
        isMultiSelectMode: multiSelect,
      });

      if (newSelection.length !== selectedItems.length) {
        setState({
          update: (prev: EditorState) => ({
            ...prev,
            selectedItems: newSelection,
          }),
          commitToUndoStack: true,
        });
      }
    },
    [draggedItem, setState, stateAsRef],
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isLeftClick(e)) {
        return;
      }

      e.stopPropagation();

      const multiSelect = e.metaKey || e.shiftKey;

      const currentState = stateAsRef.current;
      if (!currentState) {
        return;
      }

      const items = currentState.undoableState.items;
      const tracks = currentState.undoableState.tracks;
      const durationInFrames = getCompositionDuration(Object.values(items));
      const selectedItems = currentState.selectedItems;

      const { allowDrag, newSelectedItems } = calculateSelectionAndDragState({
        clickedItem: draggedItem,
        currentSelectedItemIds: selectedItems,
        isMultiSelectMode: multiSelect,
      });

      setState({
        update: (state: EditorState) => ({
          ...state,
          selectedItems: newSelectedItems,
        }),
        commitToUndoStack: true,
      });

      if (allowDrag) {
        lastPreviewRef.current = null;
        const visibleFrames = getVisibleFrames({
          fps,
          totalDurationInFrames: durationInFrames,
        });

        const getCursorFrame = (clientX: number): number | null => {
          const container = timelineScrollableContainerRef.current;
          if (!container || timelineWidth <= 0) {
            return null;
          }

          const rect = container.getBoundingClientRect();
          const xWithin = clientX - rect.left - TIMELINE_HORIZONTAL_PADDING;
          const ratio = xWithin / timelineWidth;
          const clampedRatio = Math.max(0, Math.min(ratio, 1));
          return Math.round(clampedRatio * visibleFrames);
        };

        const itemsToDrag = selectedItems.includes(draggedItem.id)
          ? selectedItems
          : [draggedItem.id];

        startDragOverlay({
          clickedItemId: draggedItem.id,
          itemIds: itemsToDrag,
          timelineWidth,
          visibleFrames,
          clickX: e.clientX,
          clickY: e.clientY,
          tracks,
          items,
        });
        forceSpecificCursor("grabbing");

        const startX = e.clientX;
        const startY = e.clientY;

        const initialScrollLeft =
          timelineScrollContainerRef.current?.scrollLeft ?? 0;
        const initialScrollTop =
          timelineScrollContainerRef.current?.scrollTop ?? 0;

        let didMove = false;

        // Precompute snap points for the drag gesture
        let snapPoints: SnapPoint[] = [];
        if (stateAsRef.current?.isSnappingEnabled) {
          snapPoints = collectSnapPoints({
            tracks,
            items,
            excludeItemIds: itemsToDrag,
          });
        }

        const onPointerMove = (pointerMoveEvent: PointerEvent) => {
          if (!didMove) {
            if (
              !hasExceededMoveThreshold(
                startX,
                startY,
                pointerMoveEvent.clientX,
                pointerMoveEvent.clientY,
              )
            ) {
              // Ignore tiny jitters
              return;
            }
            didMove = true;
            setState({
              update: (state: EditorState) =>
                markMultipleAsDraggingInTimeline(state, itemsToDrag),
              commitToUndoStack: false,
            });
          }

          updateCursorPosition(
            pointerMoveEvent.clientX,
            pointerMoveEvent.clientY,
          );

          // Calculate offsets for preview
          const currentScrollLeft =
            timelineScrollContainerRef.current?.scrollLeft ?? 0;
          const currentScrollTop =
            timelineScrollContainerRef.current?.scrollTop ?? 0;
          const scrollDifferenceX = currentScrollLeft - initialScrollLeft;
          const scrollDifferenceY = currentScrollTop - initialScrollTop;
          const currentOffsetX =
            pointerMoveEvent.clientX - startX + scrollDifferenceX;
          const currentOffsetY =
            pointerMoveEvent.clientY - startY + scrollDifferenceY;

          const draggedItemsData = collectDraggedItemsData({
            tracks,
            items,
            itemsToDrag,
          });

          const currentState = stateAsRef.current;
          if (!currentState) {
            return;
          }

          const cursorFrame = getCursorFrame(pointerMoveEvent.clientX);

          const previewPositions = calculateNewItemPositions({
            draggedItems: draggedItemsData,
            draggedItemIds: itemsToDrag,
            timelineWidth,
            offsetX: currentOffsetX,
            offsetY: currentOffsetY,
            cursorFrame,
            tracks,
            visibleFrames,
            allItems: items,
            clickedItemId: draggedItem.id,
            state: currentState,
            setSnappedPositions,
            snapPoints,
          });
          forceSpecificCursor(previewPositions ? "grabbing" : "not-allowed");

          lastPreviewRef.current = previewPositions;
          setDragPreview(previewPositions);
        };

        const onPointerUp = (pointerUpEvent: PointerEvent) => {
          const { offsetX, offsetY } = cleanupDragEvent({
            pointerUpEvent,
            startX,
            startY,
            initialScrollLeft,
            initialScrollTop,
            stopDragOverlay,
          });

          window.removeEventListener("pointermove", onPointerMove);
          window.removeEventListener("pointerup", onPointerUp);

          setDragPreview(null);
          stopForcingSpecificCursor();

          if (!didMove) {
            return; // No drag occurred; click handled by onClick
          }

          const draggedItemsData: Array<PreviewPosition> =
            collectDraggedItemsData({
              tracks,
              items,
              itemsToDrag,
            });

          const currentState = stateAsRef.current;
          if (!currentState) {
            return;
          }

          const cursorFrame = getCursorFrame(pointerUpEvent.clientX);

          const newPositions = calculateNewItemPositions({
            draggedItems: draggedItemsData,
            draggedItemIds: itemsToDrag,
            timelineWidth,
            offsetX,
            offsetY,
            cursorFrame,
            tracks,
            visibleFrames,
            allItems: items,
            clickedItemId: draggedItem.id,
            state: currentState,
            setSnappedPositions: null,
            snapPoints,
          });
          const resolvedPositions = lastPreviewRef.current ?? newPositions;
          lastPreviewRef.current = null;

          setState({
            update: (prevState: EditorState) => {
              let newState = unmarkMultipleAsDraggingInTimeline(
                prevState,
                itemsToDrag,
              );

              newState = applySnapPoint({
                state: newState,
                snapPoint: null,
              });

              if (!resolvedPositions) {
                return newState;
              }

              const { tracks: newTracks, items: newItems } =
                applyNewPositionsToState({
                  prevTracks: newState.undoableState.tracks,
                  dragPreview: resolvedPositions,
                  prevItems: newState.undoableState.items,
                  shouldRemoveEmptyTracks: true,
                });

              const baseState = {
                ...newState,
                undoableState: {
                  ...newState.undoableState,
                  tracks: newTracks,
                  items: newItems,
                },
              };

              return applyMagneticReorder({
                previousState: prevState,
                nextState: baseState,
              });
            },
            commitToUndoStack: true,
          });
        };

        window.addEventListener("pointermove", onPointerMove);
        window.addEventListener("pointerup", onPointerUp);
      }
    },
    [
      fps,
      draggedItem,
      setState,
      startDragOverlay,
      stopDragOverlay,
      timelineWidth,
      updateCursorPosition,
      stateAsRef,
      setDragPreview,
      setSnappedPositions,
    ],
  );

  return { onPointerDown, onClick };
};
