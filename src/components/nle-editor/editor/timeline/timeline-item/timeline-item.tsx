/* eslint-disable react/display-name */
import type { PlayerRef } from "@remotion/player";
import React, { memo, useMemo, useContext } from "react";
import { EditorStarterItem } from "../../items/item-type";
import { TRACK_PADDING } from "../../state/items";
import {
  getItemLeftOffset,
  getItemRoundedPosition,
  getItemWidth,
} from "../../utils/position-utils";
import {
  useSelectedItems,
  useFps,
  useAssetIfApplicable,
} from "../../utils/use-context";
import { useTimelineSize } from "../utils/use-timeline-size";
import { TimelineItemContent } from "./timeline-item-content";
import { ItemContextMenuTrigger } from "./timeline-item-context-menu-trigger";
import { TimelineItemExtendHandles } from "./timeline-item-extend-handles/timeline-item-extend-handles";
import { TimelineItemIsBeingTrimmedIndicator } from "./timeline-item-is-being-trimmed-indicator";
import { TimelineItemContainer } from "./timeline-item-layout";
import { ItemsBeingTrimmedContext } from "../../context-provider";

type TimelineItemProps = {
  item: EditorStarterItem;
  visibleFrames: number;
  top: number;
  height: number;
  trackMuted: boolean;
  playerRef: React.RefObject<PlayerRef | null>;
  timelineWidth: number;
  selectedItems: string[];
  fps: number;
  asset: any;
  isBeingTrimmed: boolean;
};

const TimelineItemInner = memo(
  ({
    item,
    visibleFrames,
    top,
    height,
    trackMuted,
    playerRef,
    timelineWidth,
    selectedItems,
    fps,
    asset,
    isBeingTrimmed,
  }: TimelineItemProps) => {
    const timelineItemWidth = getItemWidth({
      itemDurationInFrames: item.durationInFrames,
      timelineWidth,
      totalDurationInFrames: visibleFrames,
    });

    const timelineItemLeft = getItemLeftOffset({
      timelineWidth,
      totalDurationInFrames: visibleFrames,
      from: item.from,
    });

    const { roundedLeft, width, roundedDifference } = getItemRoundedPosition(
      timelineItemLeft,
      timelineItemWidth,
    );

    const style: React.CSSProperties = useMemo(() => {
      return {
        width,
        left: roundedLeft,
        top: top + TRACK_PADDING / 2,
        height: height - TRACK_PADDING,
        position: "absolute",
        zIndex: isBeingTrimmed ? 100 : undefined,
      };
    }, [width, roundedLeft, top, height, isBeingTrimmed]);

    const isSelected = selectedItems.includes(item.id);

    return (
      <ItemContextMenuTrigger item={item}>
        <div style={style}>
          <TimelineItemContainer isSelected={isSelected} item={item}>
            <TimelineItemContent
              item={item}
              height={height}
              width={width}
              roundedDifference={roundedDifference}
              trackMuted={trackMuted}
              fps={fps}
              asset={asset}
              timelineWidth={timelineWidth}
            />
            <TimelineItemIsBeingTrimmedIndicator item={item} side="left" />
            <TimelineItemIsBeingTrimmedIndicator item={item} side="right" />
          </TimelineItemContainer>
          <TimelineItemExtendHandles
            item={item}
            width={width}
            timelineWidth={timelineWidth}
            height={height}
            playerRef={playerRef}
          />
        </div>
      </ItemContextMenuTrigger>
    );
  },
  // Custom comparison: Allow position updates but child memoization prevents expensive re-renders
  (prevProps, nextProps) => {
    // Standard props
    if (
      prevProps.visibleFrames !== nextProps.visibleFrames ||
      prevProps.top !== nextProps.top ||
      prevProps.height !== nextProps.height ||
      prevProps.trackMuted !== nextProps.trackMuted ||
      prevProps.playerRef !== nextProps.playerRef ||
      prevProps.timelineWidth !== nextProps.timelineWidth ||
      prevProps.fps !== nextProps.fps ||
      prevProps.asset !== nextProps.asset ||
      prevProps.isBeingTrimmed !== nextProps.isBeingTrimmed
    ) {
      return false;
    }

    // Check if selectedItems array changed (for isSelected)
    if (prevProps.selectedItems !== nextProps.selectedItems) {
      // Only re-render if THIS item's selection state changed
      const wasSelected = prevProps.selectedItems.includes(prevProps.item.id);
      const isSelected = nextProps.selectedItems.includes(nextProps.item.id);
      if (wasSelected !== isSelected) {
        return false;
      }
    }

    // Check item properties
    const prev = prevProps.item;
    const next = nextProps.item;

    if (prev.id !== next.id) {
      return false;
    }

    // Ignore position-only changes for performance
    // This means items won't visually shift during drag, but will update instantly on pointer up
    // This is a performance tradeoff: smooth dragging vs live visual feedback
    const prevKeys = Object.keys(prev) as Array<keyof typeof prev>;
    for (const key of prevKeys) {
      if (
        key === "from" ||
        key === "top" ||
        key === "left" ||
        key === "isDraggingInTimeline"
      ) {
        continue;
      }
      if (prev[key] !== next[key]) {
        return false;
      }
    }

    // Props equal - skip re-render
    return true;
  },
);

export const TimelineItem = memo(
  ({
    item,
    visibleFrames,
    top,
    height,
    trackMuted,
    playerRef,
  }: {
    item: EditorStarterItem;
    visibleFrames: number;
    top: number;
    height: number;
    trackMuted: boolean;
    playerRef: React.RefObject<PlayerRef | null>;
  }) => {
    // Hide the item if it's being dragged
    if (item.isDraggingInTimeline) {
      return null;
    }

    // Get all context values here (not memoized) and pass as props to memoized children
    const { timelineWidth } = useTimelineSize();
    const { selectedItems } = useSelectedItems();
    const { fps } = useFps();
    const asset = useAssetIfApplicable(item);
    const itemsBeingTrimmed = useContext(ItemsBeingTrimmedContext);

    if (timelineWidth === null) {
      throw new Error("Timeline width is null");
    }

    const isBeingTrimmed = itemsBeingTrimmed.some(
      (trimmedItem) => trimmedItem.itemId === item.id,
    );

    return (
      <TimelineItemInner
        item={item}
        visibleFrames={visibleFrames}
        top={top}
        height={height}
        trackMuted={trackMuted}
        playerRef={playerRef}
        timelineWidth={timelineWidth}
        selectedItems={selectedItems}
        fps={fps}
        asset={asset}
        isBeingTrimmed={isBeingTrimmed}
      />
    );
  },
);
