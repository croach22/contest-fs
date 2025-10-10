import { PlayerRef } from "@remotion/player";
import React, { useCallback, useContext, useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { addAsset, DropPosition } from "./assets/add-asset";
import { addRemoteAsset } from "./assets/add-remote-asset";
import { CANVAS_PADDING } from "./canvas/canvas";
import { CanvasSizeContext } from "./canvas/canvas-size";
import {
  FEATURE_DROP_ASSETS_ON_CANVAS,
  FEATURE_DROP_ASSETS_ON_TIMELINE,
} from "./flags";
import { PreviewSizeContext } from "./preview-size";
import { calculateScale } from "./utils/calculate-canvas-transformation";
import {
  useCurrentStateAsRef,
  useWriteContext,
  useTimelineContext,
  useFps,
} from "./utils/use-context";
import { getTrackHeight, TRACK_DIVIDER_HEIGHT } from "./state/items";
import { useTimelineSize } from "./timeline/utils/use-timeline-size";
import { getVisibleFrames } from "./utils/get-visible-frames";
import {
  timelineRightSide,
  timelineScrollContainerRef,
} from "./utils/restore-scroll-after-zoom";

export const DropHandler: React.FC<{
  children: React.ReactNode;
  playerRef: React.RefObject<PlayerRef | null>;
  compositionHeight: number;
  compositionWidth: number;
  context: "canvas" | "timeline";
}> = ({
  children,
  playerRef,
  compositionHeight,
  compositionWidth,
  context,
}) => {
  const size = useContext(CanvasSizeContext);
  const { size: previewSize } = useContext(PreviewSizeContext);
  const timelineWriteContext = useWriteContext();
  const stateAsRef = useCurrentStateAsRef();
  const { timelineWidth } = useTimelineSize();
  const { durationInFrames } = useTimelineContext();
  const { fps } = useFps();

  const onDragOver: React.DragEventHandler = useCallback(
    (e) => {
      if (!FEATURE_DROP_ASSETS_ON_TIMELINE && context === "timeline") {
        return;
      }

      if (!FEATURE_DROP_ASSETS_ON_CANVAS && context === "canvas") {
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "copy";
    },
    [context],
  );

  const onDrop: React.DragEventHandler = useCallback(
    async (e) => {
      e.preventDefault();

      // Check feature flags for asset drops
      if (!FEATURE_DROP_ASSETS_ON_TIMELINE && context === "timeline") {
        return;
      }

      if (!FEATURE_DROP_ASSETS_ON_CANVAS && context === "canvas") {
        return;
      }

      const { current } = playerRef;
      if (!current) {
        throw new Error("playerRef is null");
      }

      let dropPosition: DropPosition | null = null;
      if (context === "canvas") {
        const containerNode = current.getContainerNode();
        if (!containerNode) {
          throw new Error("containerNode is null");
        }

        const playerRect = containerNode.getBoundingClientRect();
        if (!size) {
          throw new Error("size is null");
        }

        const scale = calculateScale({
          canvasSize: size,
          compositionHeight,
          compositionWidth,
          previewSize: previewSize.size,
        });
        const dropPositionX = Math.round((e.clientX - playerRect.left) / scale);
        const dropPositionY = Math.round((e.clientY - playerRect.top) / scale);
        dropPosition = { x: dropPositionX, y: dropPositionY };
      } else {
        dropPosition = null;
        // Map drop X to frame and seek so insertion uses cursor position
        try {
          if (timelineWidth !== null) {
            const rect = timelineRightSide.current?.getBoundingClientRect();
            const scrollLeft =
              timelineScrollContainerRef.current?.scrollLeft ?? 0;
            if (rect) {
              const xWithin = e.clientX - rect.left + scrollLeft;
              const visible = getVisibleFrames({
                fps,
                totalDurationInFrames: durationInFrames,
              });
              const frame = Math.max(
                0,
                Math.round((xWithin / timelineWidth) * visible),
              );
              playerRef.current?.seekTo(frame);
            }
          }
        } catch {
          // Ignore mapping errors and fall back to playhead
        }
      }

      const state = stateAsRef.current;
      const tracks = state?.undoableState.tracks ?? [];
      const fpsState = state?.undoableState.fps ?? 30;
      const items = state?.undoableState.items || {};

      // Compute hovered track index for final insertion
      let insertionTrackIndex: number | null = null;
      if (context === "timeline") {
        const scrollRect =
          timelineScrollContainerRef.current?.getBoundingClientRect();
        const scrollTop = timelineScrollContainerRef.current?.scrollTop ?? 0;
        if (scrollRect) {
          const yWithin = e.clientY - scrollRect.top + scrollTop;
          insertionTrackIndex = tracks?.length ?? 0; // default new track at end
          let acc = 0;
          for (let i = 0; i < (tracks.length ?? 0); i++) {
            const h = getTrackHeight({ track: tracks[i], items });
            const bandEnd = acc + h + TRACK_DIVIDER_HEIGHT;
            if (yWithin < bandEnd) {
              insertionTrackIndex = i;
              break;
            }
            acc = bandEnd;
          }
        }
      }

      // Support remote asset drops via custom payload (media-tab, storyboard) or URI list
      const remotePayload = e.dataTransfer.getData(
        "application/x-remotion-remote-asset",
      );

      // If we're dropping onto the timeline, only allow storyboard JSON or our app-origin remote payload
      if (context === "timeline") {
        if (remotePayload) {
          try {
            const parsed = JSON.parse(remotePayload) as {
              url: string;
              filename: string;
              databaseId?: number;
              startTime?: number;
              endTime?: number;
            };
            const { itemId } = await addRemoteAsset({
              remote: {
                url: parsed.url,
                filename: parsed.filename,
                databaseId: parsed.databaseId,
              },
              timelineWriteContext: timelineWriteContext,
              playerRef,
              dropPosition,
              fps: fpsState,
              compositionWidth,
              compositionHeight,
              tracks,
              insertionTrackIndex,
            });

            if (
              parsed.startTime !== undefined &&
              parsed.endTime !== undefined
            ) {
              timelineWriteContext.setState({
                update: (state) => {
                  const item = state.undoableState.items[itemId];
                  if (item && item.type === "video") {
                    const updatedItem = {
                      ...item,
                      videoStartFromInSeconds: parsed.startTime!,
                      durationInFrames: Math.round(
                        (parsed.endTime! - parsed.startTime!) * fpsState,
                      ),
                    };
                    return {
                      ...state,
                      undoableState: {
                        ...state.undoableState,
                        items: {
                          ...state.undoableState.items,
                          [itemId]: updatedItem,
                        },
                      },
                    };
                  }
                  return state;
                },
                commitToUndoStack: true,
              });
            }

            e.dataTransfer.clearData();
            return;
          } catch {
            // ignore and fall through
          }
        }
      }

      if (context === "canvas") {
        // For canvas context, allow uri-list and files as before
        const uriList = e.dataTransfer.getData("text/uri-list");
        if (uriList) {
          const url =
            uriList.split("\n").find((l) => !l.startsWith("#")) || uriList;
          const inferredName = url.split("/").pop() || "asset";
          await addRemoteAsset({
            remote: { url, filename: inferredName },
            timelineWriteContext: timelineWriteContext,
            playerRef,
            dropPosition,
            fps: fpsState,
            compositionWidth,
            compositionHeight,
            tracks,
            insertionTrackIndex,
          });
          e.dataTransfer.clearData();
          return;
        }

        for (const file of e.dataTransfer.files) {
          await addAsset({
            file,
            compositionHeight,
            compositionWidth,
            tracks: tracks,
            fps: fpsState,
            timelineWriteContext: timelineWriteContext,
            playerRef,
            dropPosition,
            filename: file.name,
            insertionTrackIndex,
          });
        }
      }

      e.dataTransfer.clearData();
    },
    [
      compositionHeight,
      compositionWidth,
      context,
      playerRef,
      previewSize.size,
      size,
      timelineWriteContext,
      stateAsRef,
      timelineWidth,
      durationInFrames,
      fps,
    ],
  );

  const style = useMemo(() => {
    if (context === "canvas") {
      return {
        padding: CANVAS_PADDING,
      };
    }

    return {};
  }, [context]);

  return (
    <AbsoluteFill onDragOver={onDragOver} onDrop={onDrop} style={style}>
      {children}
    </AbsoluteFill>
  );
};
