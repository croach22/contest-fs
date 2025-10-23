/* eslint-disable react/display-name */
import type { PlayerRef } from "@remotion/player";
import React, { memo, useMemo } from "react";
import { EditorStarterItem } from "../../items/item-type";
import { TRACK_PADDING } from "../../state/items";
import {
  getItemLeftOffset,
  getItemRoundedPosition,
  getItemWidth,
} from "../../utils/position-utils";
import { useSelectedItems } from "../../utils/use-context";
import { useTimelineSize } from "../utils/use-timeline-size";
import { TimelineItemContent } from "./timeline-item-content";
import { ItemContextMenuTrigger } from "./timeline-item-context-menu-trigger";
import { TimelineItemExtendHandles } from "./timeline-item-extend-handles/timeline-item-extend-handles";
import { TimelineItemIsBeingTrimmedIndicator } from "./timeline-item-is-being-trimmed-indicator";
import { TimelineItemContainer } from "./timeline-item-layout";

type TimelineItemProps = {
  item: EditorStarterItem;
  visibleFrames: number;
  top: number;
  height: number;
  trackMuted: boolean;
  playerRef: React.RefObject<PlayerRef | null>;
};

const TimelineItemInner = memo(
  ({
    item,
    visibleFrames,
    top,
    height,
    trackMuted,
    playerRef,
  }: TimelineItemProps) => {
    const { timelineWidth } = useTimelineSize();
    if (timelineWidth === null) {
      throw new Error("Timeline width is null");
    }

    const { selectedItems } = useSelectedItems();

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
      };
    }, [width, roundedLeft, top, height]);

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

    return (
      <TimelineItemInner
        item={item}
        visibleFrames={visibleFrames}
        top={top}
        height={height}
        trackMuted={trackMuted}
        playerRef={playerRef}
      />
    );
  },
);
