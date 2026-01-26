import { PlayerRef } from "@remotion/player";
import { useCallback, useMemo, useState } from "react";
import { TIMELINE_HORIZONTAL_PADDING } from "../../constants";
import { FEATURE_TIMELINE_MARQUEE_SELECTION } from "../../flags";
import {
  forceSpecificCursor,
  stopForcingSpecificCursor,
} from "../../force-specific-cursor";
import { MarqueeSelection } from "../../marquee-selection";
import { setSelectedItems } from "../../state/actions/set-selected-items";
import { unselectItems } from "../../state/actions/unselect-items";
import { getTrackHeight, TRACK_PADDING } from "../../state/items";
import { TICKS_HEIGHT } from "../../timeline/ticks/constants";
import { calculateFrame } from "../../timeline/utils/calculate-frame";
import { SIDE_PANEL_WIDTH } from "../../timeline/timeline-side-panel/timeline-side-panel";
import { isLeftClick } from "../is-left-click";
import {
  getItemLeftOffset,
  getItemWidth,
  getOffsetOfTrack,
} from "../position-utils";
import {
  timelineContainerRef,
  timelineScrollableContainerRef,
  timelineScrollContainerRef,
} from "../restore-scroll-after-zoom";
import { useCurrentStateAsRef, useWriteContext } from "../use-context";
import { useTimelineContainerAutoScroll } from "../use-timeline-container-auto-scroll";
import { useTimelineSeek } from "../use-timeline-seek";
import { isItemInMarquee } from "./is-item-in-marquee";

export const useTimelineMarqueeSelectionAndSeek = ({
  timelineWidth,
  timelineScrollableHeight,
  visibleFrames,
  playerRef,
}: {
  timelineScrollableHeight: number;
  visibleFrames: number;
  playerRef: React.RefObject<PlayerRef | null>;
  timelineWidth: number | null;
}) => {
  const { setState } = useWriteContext();
  const state = useCurrentStateAsRef();
  const [isUsingMarqueeSelection, setIsUsingMarqueeSelection] = useState(false);
  const [rect, setRect] = useState<MarqueeSelection | null>(null);
  const blurActiveElement = useCallback(() => {
    const activeElement = document.activeElement;
    if (!(activeElement instanceof HTMLElement)) {
      return;
    }

    if (
      activeElement instanceof HTMLInputElement ||
      activeElement instanceof HTMLTextAreaElement ||
      activeElement instanceof HTMLSelectElement ||
      activeElement.isContentEditable
    ) {
      activeElement.blur();
    }
  }, []);

  const { startTimelineSeek, isSeekingTimeline: isDraggingTimelineSeek } =
    useTimelineSeek({
      containerRef: timelineScrollableContainerRef,
      playerRef,
      totalDurationInFrames: visibleFrames,
      timelineWidth,
    });

  const seekToPointer = useCallback(
    (clientX: number) => {
      if (timelineWidth === null) {
        return;
      }

      const container = timelineScrollableContainerRef.current;
      if (!container) {
        return;
      }

      const frame = calculateFrame({
        container,
        xCoordinate: clientX,
        totalDurationInFrames: visibleFrames,
        timelineWidth,
      });

      playerRef.current?.seekTo(frame);
    },
    [playerRef, timelineWidth, visibleFrames],
  );

  useTimelineContainerAutoScroll({
    isDragging: isDraggingTimelineSeek,
    edgeThreshold: 10,
    maxScrollSpeed: 5,
  });

  const onPointerDown: React.MouseEventHandler<HTMLDivElement> = useCallback(
    (initialPointerEvent) => {
      if (timelineWidth === null) {
        return;
      }

      if (!isLeftClick(initialPointerEvent)) {
        return;
      }

      const initialClientX = initialPointerEvent.clientX;
      const initialClientY = initialPointerEvent.clientY;

      blurActiveElement();

      const y = initialClientY;
      const scrollableContainerY =
        timelineScrollContainerRef.current?.getBoundingClientRect()
          .top as number;
      const isSeekArea = y < scrollableContainerY + TICKS_HEIGHT;
      if (isSeekArea) {
        startTimelineSeek(initialPointerEvent);
        return;
      }

      if (!FEATURE_TIMELINE_MARQUEE_SELECTION) {
        seekToPointer(initialClientX);
        return;
      }

      initialPointerEvent.preventDefault();
      initialPointerEvent.stopPropagation();
      setIsUsingMarqueeSelection(true);
      setState({
        update: unselectItems,
        commitToUndoStack: false,
      });

      const { current } = timelineContainerRef;
      if (!current) {
        throw new Error("timelineContainerRef is not set");
      }

      const { current: scrollContainer } = timelineScrollContainerRef;
      if (!scrollContainer) {
        throw new Error("timelineScrollContainerRef is not set");
      }

      const timlineContainerRect = current.getBoundingClientRect();

      const startX =
        initialClientX -
        timlineContainerRect.left -
        SIDE_PANEL_WIDTH +
        scrollContainer.scrollLeft;
      const startY =
        initialClientY - timlineContainerRect.top + scrollContainer.scrollTop;

      if (startX < 0) {
        return;
      }

      forceSpecificCursor("default");

      let lastPointerEvent: PointerEvent | null = null;
      let animationFrameId: number | null = null;
      let hasDragged = false;
      const dragThreshold = 4;

      const updateMarqueeSelection = (e: PointerEvent) => {
        const endX =
          e.clientX -
          timlineContainerRect.left -
          SIDE_PANEL_WIDTH +
          scrollContainer.scrollLeft;

        const maxEndX = timelineWidth;
        const currentState = state.current;
        if (!currentState) {
          return;
        }

        const maxEndY = Math.max(
          currentState.timelineHeight + TICKS_HEIGHT,
          timelineScrollableHeight,
        );

        const endY =
          e.clientY - timlineContainerRect.top + scrollContainer.scrollTop;

        const topLeftPoint = {
          x: Math.max(0, Math.min(startX, endX, maxEndX)),
          y: Math.max(0, Math.min(startY, endY, maxEndY)),
        };
        const bottomRight = {
          x: Math.min(maxEndX, Math.max(startX, endX)),
          y: Math.min(maxEndY, Math.max(startY, endY)),
        };

        const rectToSet: MarqueeSelection = {
          start: topLeftPoint,
          end: bottomRight,
        };

        setRect(rectToSet);

        const selectedIds: string[] = [];

        const { items, tracks } = currentState.undoableState;

        for (let trackIndex = 0; trackIndex < tracks.length; trackIndex++) {
          const track = tracks[trackIndex];
          const top =
            getOffsetOfTrack({ trackIndex, tracks, items }) +
            TRACK_PADDING / 2 +
            TICKS_HEIGHT;
          const height = getTrackHeight({ track, items }) - TRACK_PADDING;

          for (const itemId of track.items) {
            const item = items[itemId];
            const timelineItemLeft =
              getItemLeftOffset({
                timelineWidth,
                totalDurationInFrames: visibleFrames,
                from: item.from,
              }) + TIMELINE_HORIZONTAL_PADDING;

            const timelineItemWidth = getItemWidth({
              itemDurationInFrames: item.durationInFrames,
              timelineWidth,
              totalDurationInFrames: visibleFrames,
            });
            if (
              isItemInMarquee({
                marquee: rectToSet,
                itemX: timelineItemLeft,
                itemY: top,
                itemEndX: timelineItemLeft + timelineItemWidth,
                itemEndY: top + height,
              })
            ) {
              selectedIds.push(itemId);
            }
          }
        }

        setState({
          update: (prev) => setSelectedItems(prev, selectedIds),
          commitToUndoStack: false,
        });
      };

      const scheduleMarqueeUpdate = (e: PointerEvent) => {
        if (!hasDragged) {
          const deltaX = Math.abs(e.clientX - initialClientX);
          const deltaY = Math.abs(e.clientY - initialClientY);
          if (deltaX >= dragThreshold || deltaY >= dragThreshold) {
            hasDragged = true;
          }
        }

        lastPointerEvent = e;

        if (animationFrameId === null) {
          animationFrameId = requestAnimationFrame(() => {
            if (lastPointerEvent) {
              updateMarqueeSelection(lastPointerEvent);
            }
            animationFrameId = null;
          });
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        scheduleMarqueeUpdate(e);
      };

      // account for `useTimelineContainerAutoScroll`
      const onScroll = () => {
        if (lastPointerEvent) {
          scheduleMarqueeUpdate(lastPointerEvent);
        }
      };

      const onPointerUp = () => {
        if (!hasDragged) {
          const seekX = lastPointerEvent?.clientX ?? initialClientX;
          seekToPointer(seekX);
        }
        cleanup();
      };

      const cleanup = () => {
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
        scrollContainer.removeEventListener("scroll", onScroll);
        if (animationFrameId !== null) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = null;
        }
        setRect(null);
        stopForcingSpecificCursor();
        setIsUsingMarqueeSelection(false);
      };

      window.addEventListener("pointermove", onPointerMove);
      window.addEventListener("pointerup", onPointerUp);
      scrollContainer.addEventListener("scroll", onScroll);
    },
    [
      blurActiveElement,
      setState,
      seekToPointer,
      timelineWidth,
      timelineScrollableHeight,
      visibleFrames,
      state,
      startTimelineSeek,
    ],
  );

  return useMemo(
    () => ({
      rect,
      onPointerDown,
      isDragging: isUsingMarqueeSelection,
    }),
    [onPointerDown, rect, isUsingMarqueeSelection],
  );
};
