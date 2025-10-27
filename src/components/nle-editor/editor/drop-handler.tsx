import { PlayerRef } from "@remotion/player";
import React, { useCallback, useContext, useMemo, useState } from "react";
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
import { EditorStarterItem } from "./items/item-type";
import { TICKS_HEIGHT } from "./timeline/ticks/constants";
import { useTimelineSize } from "./timeline/utils/use-timeline-size";
import { getVisibleFrames } from "./utils/get-visible-frames";
import {
  timelineRightSide,
  timelineScrollContainerRef,
} from "./utils/restore-scroll-after-zoom";
import { getItemRoundedPosition } from "./utils/position-utils";
import {
  clearDragPreviewMeta,
  getDragPreviewMeta,
} from "@/lib/drag-preview-meta";
import { TIMELINE_HORIZONTAL_PADDING } from "./constants";

const DEFAULT_REMOTE_DURATION_SEC = 4;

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
  const visibleFrames = useMemo(() => {
    return getVisibleFrames({
      fps,
      totalDurationInFrames: durationInFrames,
    });
  }, [durationInFrames, fps]);

  const [timelinePreview, setTimelinePreview] = useState<{
    x: number;
    width: number;
    trackTop: number;
    trackHeight: number;
  } | null>(null);
  const [lastDurationFrames, setLastDurationFrames] = useState<number | null>(
    null,
  );

  const computeTimelineDropMetrics = useCallback(
    (event: React.DragEvent) => {
      if (context !== "timeline" || timelineWidth === null || visibleFrames <= 0) {
        return null;
      }

      const scrollContainer = timelineScrollContainerRef.current;
      const timelineRect = timelineRightSide.current?.getBoundingClientRect();
      const containerNode = event.currentTarget as HTMLElement | null;
      const containerRect = containerNode?.getBoundingClientRect();

      if (!scrollContainer || !timelineRect || !containerRect) {
        return null;
      }

      const state = stateAsRef.current;
      const tracks = state?.undoableState.tracks ?? [];
      const items = state?.undoableState.items ?? {};

      const dragMeta = getDragPreviewMeta();

      let durationSeconds: number | null = null;
      if (
        dragMeta?.durationSec !== undefined &&
        Number.isFinite(dragMeta.durationSec)
      ) {
        durationSeconds = Math.max(0, dragMeta.durationSec);
      }

      try {
        const payload = event.dataTransfer.getData(
          "application/x-remotion-remote-asset",
        );
        if (payload) {
          const parsed = JSON.parse(payload) as {
            durationSec?: number;
            startTime?: number;
            endTime?: number;
          };
          if (typeof parsed.durationSec === "number") {
            durationSeconds = parsed.durationSec;
          } else if (
            typeof parsed.startTime === "number" &&
            typeof parsed.endTime === "number"
          ) {
            durationSeconds = parsed.endTime - parsed.startTime;
          }
        }
      } catch {
        // ignore malformed payloads
      }

      if (
        durationSeconds === null ||
        !Number.isFinite(durationSeconds) ||
        durationSeconds <= 0
      ) {
        durationSeconds =
          lastDurationFrames !== null
            ? lastDurationFrames / Math.max(1, fps)
            : DEFAULT_REMOTE_DURATION_SEC;
      }

      const fpsSafe = Math.max(1, fps);
      const durationFrames = Math.max(
        1,
        Math.round(durationSeconds * fpsSafe),
      );

      if (lastDurationFrames !== durationFrames) {
        setLastDurationFrames(durationFrames);
      }

      const scrollLeft = scrollContainer.scrollLeft ?? 0;
      const scrollTop = scrollContainer.scrollTop ?? 0;

      const xWithin = event.clientX - timelineRect.left + scrollLeft;
      const ratio = Math.max(0, Math.min(xWithin / timelineWidth, 1));
      const pointerFrame = Math.round(ratio * visibleFrames);

      const yWithin = event.clientY - timelineRect.top + scrollTop;
      let trackOffset = 0;
      let trackHeight = tracks.length
        ? getTrackHeight({ track: tracks[tracks.length - 1], items })
        : 80;
      let trackIndex = tracks.length;
      for (let i = 0; i < tracks.length; i++) {
        const height = getTrackHeight({ track: tracks[i], items });
        const bandEnd = trackOffset + height + TRACK_DIVIDER_HEIGHT;
        if (yWithin < bandEnd) {
          trackHeight = height;
          trackIndex = i;
          break;
        }
        trackOffset = bandEnd;
      }
      if (tracks.length === 0) {
        trackIndex = 0;
      }

      const localTrackTop = TICKS_HEIGHT + trackOffset - scrollTop;

      let startFrame = pointerFrame;
      if (trackIndex < tracks.length) {
        const targetTrack = tracks[trackIndex];
        if (targetTrack.items.length > 0) {
          const sortedItems = targetTrack.items
            .map((id) => items[id])
            .filter((item): item is EditorStarterItem => Boolean(item))
            .sort((a, b) => a.from - b.from);

          const candidates: number[] = [0];
          for (const item of sortedItems) {
            candidates.push(item.from + item.durationInFrames);
          }

          let closest = candidates[0];
          let minDiff = Math.abs(pointerFrame - closest);
          for (const candidate of candidates) {
            const diff = Math.abs(pointerFrame - candidate);
            if (diff < minDiff) {
              minDiff = diff;
              closest = candidate;
            }
          }

          startFrame = closest;
        } else {
          startFrame = 0;
        }
      } else {
        startFrame = 0;
      }

      const boundedFrame = Math.max(0, Math.min(startFrame, visibleFrames));

      const timelineItemLeft =
        (boundedFrame / Math.max(1, visibleFrames)) * timelineWidth;
      const timelineItemWidth =
        (durationFrames / Math.max(1, visibleFrames)) * timelineWidth;

      const {
        roundedLeft,
        width: roundedWidth,
      } = getItemRoundedPosition(timelineItemLeft, timelineItemWidth);

      const leftWithinViewport =
        roundedLeft + TIMELINE_HORIZONTAL_PADDING - scrollLeft;
      const clampedX = Math.max(
        0,
        Math.min(leftWithinViewport, timelineRect.width),
      );
      const clampedTrackTop = Math.max(
        -TICKS_HEIGHT,
        Math.min(localTrackTop, timelineRect.height),
      );

      const leftOffset = timelineRect.left - containerRect.left;
      const topOffset = timelineRect.top - containerRect.top;

      const maxWidthInView = Math.max(
        0,
        Math.min(roundedWidth, timelineRect.width - clampedX),
      );

      return {
        x: leftOffset + clampedX,
        width: maxWidthInView,
        trackTop: topOffset + clampedTrackTop,
        trackHeight,
        trackIndex,
        startFrame: boundedFrame,
        durationFrames,
      };
    },
    [
      context,
      fps,
      lastDurationFrames,
      setLastDurationFrames,
      stateAsRef,
      timelineWidth,
      visibleFrames,
    ],
  );

  const updateTimelinePreview = useCallback(
    (event: React.DragEvent) => {
      const metrics = computeTimelineDropMetrics(event);
      if (!metrics) {
        setTimelinePreview(null);
        return;
      }

      setTimelinePreview({
        x: metrics.x,
        width: metrics.width,
        trackTop: metrics.trackTop,
        trackHeight: metrics.trackHeight,
      });
    },
    [computeTimelineDropMetrics],
  );

  const clearTimelinePreview = useCallback(() => {
    setTimelinePreview(null);
  }, []);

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
      if (context === "timeline") {
        updateTimelinePreview(e);
      }
    },
    [context, updateTimelinePreview],
  );

  const onDrop: React.DragEventHandler = useCallback(
    async (e) => {
      e.preventDefault();

      const dropMetrics =
        context === "timeline" ? computeTimelineDropMetrics(e) : null;

      clearTimelinePreview();
      const cleanup = () => {
        clearDragPreviewMeta();
        setLastDurationFrames(null);
      };

      // Check feature flags for asset drops
      if (!FEATURE_DROP_ASSETS_ON_TIMELINE && context === "timeline") {
        cleanup();
        return;
      }

      if (!FEATURE_DROP_ASSETS_ON_CANVAS && context === "canvas") {
        cleanup();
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
        if (dropMetrics) {
          try {
            playerRef.current?.seekTo(dropMetrics.startFrame);
          } catch {
            // Ignore seek errors and fall back to current playhead
          }
        } else {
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
      }

      const state = stateAsRef.current;
      const tracks = state?.undoableState.tracks ?? [];
      const fpsState = state?.undoableState.fps ?? 30;
      const items = state?.undoableState.items || {};

      // Compute hovered track index for final insertion
      let insertionTrackIndex: number | null = null;
      if (context === "timeline") {
        if (dropMetrics) {
          insertionTrackIndex = Math.max(
            0,
            Math.min(dropMetrics.trackIndex, tracks.length),
          );
        } else {
          const scrollRect =
            timelineScrollContainerRef.current?.getBoundingClientRect();
          const scrollTop =
            timelineScrollContainerRef.current?.scrollTop ?? 0;
          if (scrollRect) {
            const yWithin = e.clientY - scrollRect.top + scrollTop;
            insertionTrackIndex = tracks.length ?? 0; // default new track at end
            let acc = 0;
            for (let i = 0; i < tracks.length; i++) {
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
      }

      // Support remote asset drops via custom payload (media-tab, storyboard) or URI list
      const remotePayloadRaw = e.dataTransfer.getData(
        "application/x-remotion-remote-asset",
      );
      let remotePayload:
        | {
            url: string;
            filename: string;
            databaseId?: number;
            startTime?: number;
            endTime?: number;
            durationSec?: number;
            trickplayUrl?: string | null;
          }
        | null = null;
      if (remotePayloadRaw) {
        try {
          remotePayload = JSON.parse(remotePayloadRaw);
        } catch {
          remotePayload = null;
        }
      }

      // If we're dropping onto the timeline, only allow storyboard JSON or our app-origin remote payload
      if (context === "timeline") {
        if (remotePayload) {
          try {
            const { itemId } = await addRemoteAsset({
              remote: {
                url: remotePayload.url,
                filename: remotePayload.filename,
                databaseId: remotePayload.databaseId,
                trickplayUrl: remotePayload.trickplayUrl,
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
                const itemsInState = state.undoableState.items;
                const existingItem = itemsInState[itemId];
                if (!existingItem || existingItem.type !== "video") {
                  return state;
                }

                let updatedItem = existingItem;

                if (
                  typeof remotePayload?.startTime === "number" &&
                  typeof remotePayload?.endTime === "number"
                ) {
                  const clampedDuration = Math.max(
                    1,
                    Math.round(
                      (remotePayload.endTime - remotePayload.startTime) *
                        fpsState,
                    ),
                  );
                  updatedItem = {
                    ...existingItem,
                    videoStartFromInSeconds: remotePayload.startTime,
                    durationInFrames: clampedDuration,
                  };
                }

                const targetStartFrame =
                  dropMetrics?.startFrame ?? existingItem.from ?? 0;

                const tracksWithItem = state.undoableState.tracks;
                const trackIndexContainingItem = tracksWithItem.findIndex((t) =>
                  t.items.includes(itemId),
                );

                if (trackIndexContainingItem === -1) {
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

                const originalTrack = tracksWithItem[trackIndexContainingItem];
                const makeEntry = (id: string) => {
                  const item = state.undoableState.items[id];
                  return {
                    id,
                    from: item?.from ?? 0,
                    originalIndex: originalTrack.items.indexOf(id),
                  };
                };

                const before = originalTrack.items
                  .filter((id) => id !== itemId)
                  .map(makeEntry)
                  .filter((entry) => entry.from < targetStartFrame)
                  .sort(
                    (a, b) =>
                      a.from - b.from || a.originalIndex - b.originalIndex,
                  )
                  .map((entry) => entry.id);

                const after = originalTrack.items
                  .filter((id) => id !== itemId)
                  .map(makeEntry)
                  .filter((entry) => entry.from >= targetStartFrame)
                  .sort(
                    (a, b) =>
                      a.from - b.from || a.originalIndex - b.originalIndex,
                  )
                  .map((entry) => entry.id);

                const orderedIds = [...before, itemId, ...after];

                const normalizedItems: Record<string, EditorStarterItem> = {
                  ...state.undoableState.items,
                  [itemId]: updatedItem,
                };
                let cursor = 0;
                for (const id of orderedIds) {
                  const item = normalizedItems[id];
                  if (!item) {
                    continue;
                  }
                  normalizedItems[id] = { ...item, from: cursor };
                  cursor += item.durationInFrames;
                }

                const updatedTracks = tracksWithItem.map((track, idx) =>
                  idx === trackIndexContainingItem
                    ? { ...track, items: orderedIds }
                    : track,
                );

                return {
                  ...state,
                  undoableState: {
                    ...state.undoableState,
                    tracks: updatedTracks,
                    items: normalizedItems,
                  },
                };
              },
              commitToUndoStack: true,
            });

            cleanup();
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
          cleanup();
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
      cleanup();
    },
    [
      clearTimelinePreview,
      compositionHeight,
      compositionWidth,
      context,
      computeTimelineDropMetrics,
      playerRef,
      previewSize.size,
      size,
      timelineWriteContext,
      stateAsRef,
      timelineWidth,
      durationInFrames,
      fps,
      setLastDurationFrames,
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

  const handleDragLeave: React.DragEventHandler = useCallback(
    (event) => {
      if (context !== "timeline") {
        clearTimelinePreview();
        return;
      }

      const related = event.relatedTarget as Node | null;
      if (related && event.currentTarget.contains(related)) {
        return;
      }

      clearTimelinePreview();
    },
    [clearTimelinePreview, context],
  );

  return (
    <AbsoluteFill
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragLeave={handleDragLeave}
      style={style}
    >
      {children}
      {context === "timeline" && timelinePreview ? (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <div
            className="absolute rounded-md border-2 border-sky-400/70 bg-sky-400/15"
            style={{
              transform: `translate(${timelinePreview.x}px, ${timelinePreview.trackTop}px)`,
              boxSizing: "border-box",
              width: `${Math.max(0, timelinePreview.width)}px`,
              height: `${timelinePreview.trackHeight}px`,
            }}
          />
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};
