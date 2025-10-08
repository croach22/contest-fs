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

interface StoryboardClipSelection {
  type: "storyboard-clip-selection";
  segmentId: string;
  assetId: number;
  sourceUrl: string;
  startTime: number;
  endTime: number;
  duration: number;
  thumbnailUrl: string;
  filename?: string;
}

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

  const isStoryboardClipDrag = useCallback((e: React.DragEvent): boolean => {
    // During dragover, we can't access the data, so check the types instead
    const types = Array.from(e.dataTransfer.types);
    return types.includes("application/json");
  }, []);

  const onDragOver: React.DragEventHandler = useCallback(
    (e) => {
      // Always allow storyboard clip selection drags
      const isStoryboardClip = isStoryboardClipDrag(e);

      // Check feature flags only for non-storyboard drops
      if (!isStoryboardClip) {
        if (!FEATURE_DROP_ASSETS_ON_TIMELINE && context === "timeline") {
          return;
        }

        if (!FEATURE_DROP_ASSETS_ON_CANVAS && context === "canvas") {
          return;
        }
      }

      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "copy";
    },
    [context, isStoryboardClipDrag],
  );

  const handleStoryboardClipDrop = useCallback(
    async (e: React.DragEvent, clipData: StoryboardClipSelection) => {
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

      const { itemId } = await addRemoteAsset({
        remote: {
          url: clipData.sourceUrl,
          filename: clipData.filename || `segment_${clipData.segmentId}.mp4`,
          databaseId: clipData.assetId,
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

      timelineWriteContext.setState({
        update: (state) => {
          const item = state.undoableState.items[itemId];
          if (item && item.type === "video") {
            // Calculate the drop frame position from the mouse X position
            let dropFrame = 0;
            if (context === "timeline" && timelineWidth !== null) {
              try {
                const rect = timelineRightSide.current?.getBoundingClientRect();
                const scrollLeft =
                  timelineScrollContainerRef.current?.scrollLeft ?? 0;
                if (rect) {
                  const xWithin = e.clientX - rect.left + scrollLeft;
                  const visible = getVisibleFrames({
                    fps: fpsState,
                    totalDurationInFrames: durationInFrames,
                  });
                  dropFrame = Math.max(
                    0,
                    Math.round((xWithin / timelineWidth) * visible),
                  );
                }
              } catch {
                // Fall back to current playhead position or item's original position
                dropFrame = item.from;
              }
            } else {
              // For canvas drops, keep original position
              dropFrame = item.from;
            }

            const updatedItem = {
              ...item,
              from: dropFrame, // Position item at drop location
              startInVideo: Math.round(clipData.startTime * fpsState),
              durationInFrames: Math.round(
                (clipData.endTime - clipData.startTime) * fpsState,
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

      e.dataTransfer.clearData();
    },
    [
      playerRef,
      context,
      size,
      compositionHeight,
      compositionWidth,
      previewSize.size,
      timelineWidth,
      fps,
      durationInFrames,
      stateAsRef,
      timelineWriteContext,
    ],
  );

  const onDrop: React.DragEventHandler = useCallback(
    async (e) => {
      e.preventDefault();

      // Handle storyboard clip selection drops first (always enabled)
      const storyboardClipData = e.dataTransfer.getData("application/json");
      if (storyboardClipData) {
        try {
          const clipData = JSON.parse(
            storyboardClipData,
          ) as StoryboardClipSelection;
          if (clipData.type === "storyboard-clip-selection") {
            // This functionality should work regardless of feature flags
            await handleStoryboardClipDrop(e, clipData);
            return;
          }
        } catch {
          // ignore and fall through to other handlers
        }
      }

      // Check feature flags for other asset drops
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

      // Support remote asset drops via custom payload (media-tab) or URI list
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
            };
            await addRemoteAsset({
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

            e.dataTransfer.clearData();
            return;
          } catch {
            // ignore and fall through
          }
        }
      }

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
      handleStoryboardClipDrop,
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
