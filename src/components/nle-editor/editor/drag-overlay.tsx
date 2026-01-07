import React, { useMemo } from "react";
import { createPortal } from "react-dom";
import { TIMELINE_HORIZONTAL_PADDING } from "./constants";
import { ItemMeta, useDragOverlay } from "./drag-overlay-provider";
import { EditorStarterItem } from "./items/item-type";
import { TimelineItemDragOverlay } from "./timeline/timeline-item/timeline-item-drag-overlay";
import { getItemLeftOffset } from "./utils/position-utils";
import { timelineScrollableContainerRef } from "./utils/restore-scroll-after-zoom";
import { useAllItems, useAssetIfApplicable, useFps } from "./utils/use-context";
import { Z_INDEX_DRAG_OVERLAY } from "./z-indices";

const DragOverlayItem: React.FC<{
  item: EditorStarterItem;
  meta: ItemMeta;
  cursorPosition: { x: number; y: number };
  timelineWidth: number;
  visibleFrames: number;
  trackMuted: boolean;
  snappedFrame: number | undefined;
  fps: number;
}> = ({
  item,
  meta,
  cursorPosition,
  timelineWidth,
  visibleFrames,
  trackMuted,
  snappedFrame,
  fps,
}) => {
  const asset = useAssetIfApplicable(item);
  const style: React.CSSProperties = useMemo(() => {
    let left: number;

    const scrollable = timelineScrollableContainerRef.current;

    if (snappedFrame !== undefined) {
      // When snapping, calculate absolute position based on snapped frame
      const containerRect = scrollable?.getBoundingClientRect();
      if (!containerRect) {
        throw new Error("Container rect not found");
      }
      const scrollLeft = scrollable?.scrollLeft ?? 0;
      const itemLeft = getItemLeftOffset({
        timelineWidth,
        totalDurationInFrames: visibleFrames,
        from: snappedFrame,
      });
      left = containerRect.left + itemLeft + TIMELINE_HORIZONTAL_PADDING;
      left -= scrollLeft;
    } else {
      // No snapping, use cursor position with offset
      left = cursorPosition.x - meta.initialOffset.x;
    }

    return {
      position: "fixed",
      top: cursorPosition.y - meta.initialOffset.y,
      left,
      pointerEvents: "none",
      zIndex: Z_INDEX_DRAG_OVERLAY,
    };
  }, [cursorPosition, meta, snappedFrame, timelineWidth, visibleFrames]);

  return (
    <div key={meta.id} style={style}>
      <TimelineItemDragOverlay
        item={item}
        timelineWidth={timelineWidth}
        visibleFrames={visibleFrames}
        height={meta.height}
        trackMuted={trackMuted}
        fps={fps}
        asset={asset}
      />
    </div>
  );
};

const InnerDragOverlay: React.FC<{
  itemsMeta: ItemMeta[];
  cursorPosition: { x: number; y: number };
  timelineWidth: number;
  visibleFrames: number;
  trackMuted: boolean;
  snappedPositions: Record<string, number> | null;
}> = ({
  itemsMeta,
  cursorPosition,
  timelineWidth,
  visibleFrames,
  trackMuted,
  snappedPositions,
}) => {
  const allItems = useAllItems();
  const { fps } = useFps();

  return createPortal(
    <>
      {itemsMeta.map((meta) => {
        const item = allItems.items[meta.id];
        if (!item || !item.isDraggingInTimeline) {
          return null;
        }

        const snappedFrame = snappedPositions?.[meta.id];

        return (
          <DragOverlayItem
            key={meta.id}
            item={item}
            meta={meta}
            cursorPosition={cursorPosition}
            timelineWidth={timelineWidth}
            visibleFrames={visibleFrames}
            trackMuted={trackMuted}
            snappedFrame={snappedFrame}
            fps={fps}
          />
        );
      })}
    </>,
    document.body,
  );
};

export const DraggingTimelineItems: React.FC = () => {
  const {
    isDragging,
    draggedItemIds,
    itemsMeta,
    cursorPosition,
    timelineWidth,
    visibleFrames,
    snappedPositions,
  } = useDragOverlay();

  if (!isDragging || draggedItemIds.length === 0 || !cursorPosition) {
    return null;
  }

  return (
    <InnerDragOverlay
      itemsMeta={itemsMeta}
      cursorPosition={cursorPosition}
      timelineWidth={timelineWidth}
      visibleFrames={visibleFrames}
      trackMuted={false}
      snappedPositions={snappedPositions}
    />
  );
};
