import type { PlayerRef } from "@remotion/player";
import React, { memo, useCallback, useMemo, useState } from "react";
import { usePlayerScrubContext } from "../../../context/player-scrub-context";
import { EditorStarterItem } from "../../../items/item-type";
import { isLeftClick } from "../../../utils/is-left-click";
import {
  useAssetIfApplicable,
  useCurrentStateAsRef,
  useFps,
  useWriteContext,
} from "../../../utils/use-context";
import { useTimelineContainerAutoScroll } from "../../../utils/use-timeline-container-auto-scroll";
import { TimelineItemExtendHandle } from "../timeline-item-extend-handle";
import { onExtendHandler, TrimPreviewCallbacks } from "./on-extend-handler";

interface TimelineItemExtendHandlesProps {
  item: EditorStarterItem;
  timelineWidth: number;
  width: number;
  height: number;
  playerRef: React.RefObject<PlayerRef | null>;
}

const EXTEND_HANDLE_TARGET_WIDTH = 6;

export const TimelineItemExtendHandles = memo(
  ({
    item,
    timelineWidth,
    width,
    height,
    playerRef,
  }: TimelineItemExtendHandlesProps) => {
    const { setState } = useWriteContext();
    const stateAsRef = useCurrentStateAsRef();
    const { fps } = useFps();
    const normalizedFps = fps === 0 ? 1 : fps;
    const asset = useAssetIfApplicable(item);
    const playerScrubContext = usePlayerScrubContext();
    const [isDragging, setIsDragging] = useState(false);

    useTimelineContainerAutoScroll({
      isDragging,
      edgeThreshold: 10,
      maxScrollSpeed: 5,
    });

    const previewMetadata = useMemo(() => {
      if (!asset || asset.type !== "video" || !asset.trickplayUrl) {
        return null;
      }
      return {
        trickplayUrl: asset.trickplayUrl,
        durationInSeconds: asset.durationInSeconds,
      };
    }, [asset]);

    const getInitialPreviewTime = useCallback(
      (side: "left" | "right") => {
        if (item.type !== "video") {
          return 0;
        }

        if (side === "left") {
          return item.videoStartFromInSeconds;
        }

        return (
          item.videoStartFromInSeconds + item.durationInFrames / normalizedFps
        );
      },
      [item, normalizedFps],
    );

    const getClipBounds = useCallback(() => {
      if (item.type !== "video") {
        return { start: 0, end: 0 };
      }

      const start = item.videoStartFromInSeconds;
      const end = start + item.durationInFrames / normalizedFps;

      return { start, end };
    }, [item, normalizedFps]);

    const startPreview = useCallback(
      (side: "left" | "right") => {
        if (
          !previewMetadata ||
          !playerScrubContext.isAvailable ||
          item.type !== "video"
        ) {
          return;
        }

        const initialTime = getInitialPreviewTime(side);
        const { start, end } = getClipBounds();

        playerScrubContext.loadSegmentVideo(
          previewMetadata.trickplayUrl,
          start,
          end,
          initialTime,
        );
        playerScrubContext.updateSegmentTime(initialTime);
      },
      [
        previewMetadata,
        playerScrubContext,
        item,
        getClipBounds,
        getInitialPreviewTime,
      ],
    );

    const previewCallbacks = useMemo<TrimPreviewCallbacks | undefined>(() => {
      if (!previewMetadata || !playerScrubContext.isAvailable) {
        return undefined;
      }

      return {
        update: (timeInSeconds: number) => {
          playerScrubContext.updateSegmentTime(timeInSeconds);
        },
        close: () => {
          playerScrubContext.closeVideoOverlay();
        },
      };
    }, [playerScrubContext, previewMetadata]);

    const onPointerDownHandleLeft = useCallback(
      (pointerDownEvent: React.PointerEvent<HTMLDivElement>) => {
        if (!isLeftClick(pointerDownEvent)) {
          return;
        }

        setIsDragging(true);

        pointerDownEvent.preventDefault();
        pointerDownEvent.stopPropagation();

        startPreview("left");

        onExtendHandler({
          pointerDownEvent,
          setState,
          timelineWidth,
          stateAsRef,
          extend: {
            type: "left",
            clickedItemId: item.id,
          },
          height,
          previewCallbacks,
          playerRef,
          onDragEnd: () => setIsDragging(false),
        });
      },
      [
        startPreview,
        item.id,
        setState,
        stateAsRef,
        timelineWidth,
        height,
        previewCallbacks,
        playerRef,
      ],
    );

    const onPointerDownHandleRight = useCallback(
      (pointerDownEvent: React.PointerEvent<HTMLDivElement>) => {
        if (!isLeftClick(pointerDownEvent)) {
          return;
        }

        pointerDownEvent.preventDefault();
        pointerDownEvent.stopPropagation();

        setIsDragging(true);

        startPreview("right");

        onExtendHandler({
          pointerDownEvent,
          setState,
          timelineWidth,
          stateAsRef,
          extend: {
            type: "right",
            clickedItemId: item.id,
          },
          height,
          previewCallbacks,
          playerRef,
          onDragEnd: () => setIsDragging(false),
        });
      },
      [
        startPreview,
        item.id,
        setState,
        stateAsRef,
        timelineWidth,
        height,
        previewCallbacks,
        playerRef,
      ],
    );

    const leftStyle = useMemo(() => {
      return {
        width: Math.max(1, Math.min(width / 2, EXTEND_HANDLE_TARGET_WIDTH)),
        left: -1,
      };
    }, [width]);

    const rightStyle = useMemo(() => {
      return {
        width: Math.max(1, Math.min(width / 2, EXTEND_HANDLE_TARGET_WIDTH)),
        right: -1,
      };
    }, [width]);

    return (
      <>
        <TimelineItemExtendHandle
          className="cursor-e-resize"
          onPointerDown={onPointerDownHandleLeft}
          style={leftStyle}
        />
        <TimelineItemExtendHandle
          className="cursor-w-resize"
          onPointerDown={onPointerDownHandleRight}
          style={rightStyle}
        />
      </>
    );
  },
);

TimelineItemExtendHandles.displayName = "TimelineItemExtendHandles";
