import { PlayerRef } from "@remotion/player";
import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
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
import { getTrackLayoutHeight, TRACK_DIVIDER_HEIGHT } from "./state/items";
import { EditorStarterItem } from "./items/item-type";
import { TICKS_HEIGHT } from "./timeline/ticks/constants";
import { useTimelineSize } from "./timeline/utils/use-timeline-size";
import { getVisibleFrames } from "./utils/get-visible-frames";
import {
  timelineRightSide,
  timelineScrollContainerRef,
} from "./utils/restore-scroll-after-zoom";
import { getItemRoundedPosition } from "./utils/position-utils";
import { getMainTrackIndex } from "./utils/magnetic-timeline";
import {
  clearDragPreviewMeta,
  getDragPreviewMeta,
} from "@/lib/drag-preview-meta";
import { useDragPreviewSetter } from "./timeline/drag-preview-provider";
import {
  TIMELINE_HORIZONTAL_PADDING,
  TIMELINE_TRACKS_TOP_PADDING,
} from "./constants";

const DEFAULT_REMOTE_DURATION_SEC = 4;

const formatDurationLabel = (duration: number | null) => {
  if (duration === null || !Number.isFinite(duration) || duration <= 0) {
    return null;
  }

  if (duration < 10) {
    return `${duration.toFixed(1)}s`;
  }

  if (duration < 60) {
    return `${Math.round(duration)}s`;
  }

  const minutes = Math.floor(duration / 60);
  const seconds = Math.round(duration % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

type TimelinePreviewState = {
  viewportLeft: number;
  viewportTop: number;
  viewportWidth: number;
  viewportHeight: number;
  clipLeft: number;
  clipWidth: number;
  trackTop: number;
  trackHeight: number;
  trackIndex: number;
  isNewTrack: boolean;
};

type TimelineDropMetrics = TimelinePreviewState & {
  startFrame: number;
  durationFrames: number;
  insertionTrackIndex: number;
  forceCreateNewTrack: boolean;
};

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
  const setDragPreview = useDragPreviewSetter();
  const visibleFrames = useMemo(() => {
    return getVisibleFrames({
      fps,
      totalDurationInFrames: durationInFrames,
    });
  }, [durationInFrames, fps]);

  const [timelinePreview, setTimelinePreview] =
    useState<TimelinePreviewState | null>(null);
  const [lastDurationFrames, setLastDurationFrames] = useState<number | null>(
    null,
  );
  const [globalDragPointer, setGlobalDragPointer] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [globalDragDuration, setGlobalDragDuration] = useState<number | null>(
    null,
  );
  const [isPointerInsideTimeline, setIsPointerInsideTimeline] = useState(false);
  const floatingDurationLabel = useMemo(() => {
    return formatDurationLabel(globalDragDuration);
  }, [globalDragDuration]);

  const computeTimelineDropMetrics = useCallback(
    (event: React.DragEvent): TimelineDropMetrics | null => {
      if (
        context !== "timeline" ||
        timelineWidth === null ||
        visibleFrames <= 0
      ) {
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
      const durationFrames = Math.max(1, Math.round(durationSeconds * fpsSafe));

      if (lastDurationFrames !== durationFrames) {
        setLastDurationFrames(durationFrames);
      }

      const scrollLeft = scrollContainer.scrollLeft ?? 0;
      const scrollTop = scrollContainer.scrollTop ?? 0;

      const xWithin = event.clientX - timelineRect.left + scrollLeft;
      const ratio = Math.max(0, Math.min(xWithin / timelineWidth, 1));
      const pointerFrame = Math.round(ratio * visibleFrames);

      const yWithin = event.clientY - timelineRect.top + scrollTop;
      const hasTracks = tracks.length > 0;
      const mainTrackIndex = getMainTrackIndex(tracks);

      const trackMetrics: Array<{
        index: number;
        top: number;
        height: number;
        bottom: number;
        dividerBottom: number;
      }> = [];
      let offset = TIMELINE_TRACKS_TOP_PADDING;
      for (let i = 0; i < tracks.length; i++) {
        const height = getTrackLayoutHeight({
          track: tracks[i],
          items,
          trackIndex: i,
          tracks,
        });
        const top = offset;
        const bottom = top + height;
        const dividerBottom = bottom + TRACK_DIVIDER_HEIGHT;
        trackMetrics.push({
          index: i,
          top,
          height,
          bottom,
          dividerBottom,
        });
        offset = dividerBottom;
      }

      let trackIndex = hasTracks ? mainTrackIndex : 0;
      let insertionTrackIndex = trackIndex;
      let forceCreateNewTrack = !hasTracks;
      let isNewTrack = !hasTracks;
      let trackOffset = hasTracks
        ? (trackMetrics[trackIndex]?.top ?? TIMELINE_TRACKS_TOP_PADDING)
        : TIMELINE_TRACKS_TOP_PADDING;
      let trackHeight = hasTracks
        ? (trackMetrics[trackIndex]?.height ?? 80)
        : 80;

      if (hasTracks) {
        let resolved = false;
        const firstTrackTop =
          trackMetrics[0]?.top ?? TIMELINE_TRACKS_TOP_PADDING;

        if (yWithin < firstTrackTop) {
          trackIndex = 0;
          insertionTrackIndex = 0;
          forceCreateNewTrack = true;
          isNewTrack = true;
          trackOffset = firstTrackTop;
          trackHeight = trackMetrics[0]?.height ?? trackHeight;
          resolved = true;
        }

        if (!resolved) {
          for (const metric of trackMetrics) {
            if (yWithin >= metric.top && yWithin < metric.bottom) {
              trackIndex = metric.index;
              insertionTrackIndex = metric.index;
              forceCreateNewTrack = false;
              isNewTrack = false;
              trackOffset = metric.top;
              trackHeight = metric.height;
              resolved = true;
              break;
            }

            if (
              yWithin >= metric.bottom &&
              yWithin < metric.dividerBottom &&
              metric.index < mainTrackIndex
            ) {
              const insertIndex = metric.index + 1;
              const nextMetric = trackMetrics[insertIndex];
              trackIndex = insertIndex;
              insertionTrackIndex = insertIndex;
              forceCreateNewTrack = true;
              isNewTrack = true;
              trackOffset = nextMetric?.top ?? metric.dividerBottom;
              trackHeight = nextMetric?.height ?? metric.height;
              resolved = true;
              break;
            }
          }
        }

        if (!resolved && trackMetrics[mainTrackIndex]) {
          const mainMetric = trackMetrics[mainTrackIndex];

          if (yWithin >= mainMetric.dividerBottom) {
            trackIndex = mainMetric.index + 1;
            insertionTrackIndex = mainMetric.index + 1;
            forceCreateNewTrack = true;
            isNewTrack = true;
            trackOffset = mainMetric.dividerBottom;
            trackHeight = mainMetric.height;
          } else {
            trackIndex = mainMetric.index;
            insertionTrackIndex = mainMetric.index;
            forceCreateNewTrack = false;
            isNewTrack = false;
            trackOffset = mainMetric.top;
            trackHeight = mainMetric.height;
          }
        }
      }

      const localTrackTop = TICKS_HEIGHT + trackOffset - scrollTop;

      let startFrame = pointerFrame;
      if (!isNewTrack && trackIndex === mainTrackIndex) {
        const targetTrack = tracks[trackIndex];
        if (targetTrack && targetTrack.items.length > 0) {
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
        }
      }

      const boundedFrame = Math.max(0, Math.min(startFrame, visibleFrames));

      const timelineItemLeft =
        (boundedFrame / Math.max(1, visibleFrames)) * timelineWidth;
      const timelineItemWidth =
        (durationFrames / Math.max(1, visibleFrames)) * timelineWidth;

      const { roundedLeft, width: roundedWidth } = getItemRoundedPosition(
        timelineItemLeft,
        timelineItemWidth,
      );

      const leftWithinViewport =
        roundedLeft + TIMELINE_HORIZONTAL_PADDING - scrollLeft;
      const trackTopWithinViewport = Math.max(
        -TICKS_HEIGHT,
        Math.min(localTrackTop, timelineRect.height),
      );

      const leftOffset = timelineRect.left - containerRect.left;
      const topOffset = timelineRect.top - containerRect.top;

      return {
        viewportLeft: leftOffset,
        viewportTop: topOffset,
        viewportWidth: timelineRect.width,
        viewportHeight: timelineRect.height,
        clipLeft: leftWithinViewport,
        clipWidth: roundedWidth,
        trackTop: trackTopWithinViewport,
        trackHeight,
        trackIndex,
        isNewTrack,
        startFrame: boundedFrame,
        durationFrames,
        insertionTrackIndex,
        forceCreateNewTrack,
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
        setDragPreview(null);
        return;
      }

      setTimelinePreview({
        viewportLeft: metrics.viewportLeft,
        viewportTop: metrics.viewportTop,
        viewportWidth: metrics.viewportWidth,
        viewportHeight: metrics.viewportHeight,
        clipLeft: metrics.clipLeft,
        clipWidth: metrics.clipWidth,
        trackTop: metrics.trackTop,
        trackHeight: metrics.trackHeight,
        trackIndex: metrics.trackIndex,
        isNewTrack: metrics.isNewTrack,
      });

      if (!metrics.isNewTrack || context !== "timeline") {
        setDragPreview(null);
        return;
      }

      const tracks = stateAsRef.current?.undoableState.tracks ?? [];
      let trackInsertions:
        | { type: "top"; count: number }
        | { type: "bottom"; count: number }
        | { type: "between"; trackIndex: number; count: number }
        | null = null;

      if (tracks.length === 0 || metrics.insertionTrackIndex <= 0) {
        trackInsertions = { type: "top", count: 1 };
      } else if (metrics.insertionTrackIndex >= tracks.length) {
        trackInsertions = { type: "bottom", count: 1 };
      } else {
        trackInsertions = {
          type: "between",
          trackIndex: metrics.insertionTrackIndex,
          count: 1,
        };
      }

      setDragPreview({
        positions: [],
        trackInsertions,
        itemsBeingDragged: [],
        snapPoint: null,
      });
    },
    [computeTimelineDropMetrics, context, setDragPreview, stateAsRef],
  );

  const clearTimelinePreview = useCallback(() => {
    setTimelinePreview(null);
    setDragPreview(null);
  }, [setDragPreview]);

  useEffect(() => {
    if (context !== "timeline" || typeof window === "undefined") {
      return;
    }

    let animationFrame: number | null = null;

    const cancelScheduledUpdate = () => {
      if (animationFrame !== null) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = null;
      }
    };

    const resetGlobalPreview = () => {
      cancelScheduledUpdate();
      setGlobalDragPointer(null);
      setGlobalDragDuration(null);
      setIsPointerInsideTimeline(false);
    };

    const commitPointerUpdate = (
      clientX: number,
      clientY: number,
      durationSec: number | undefined,
    ) => {
      setGlobalDragPointer({ x: clientX, y: clientY });
      setGlobalDragDuration(
        typeof durationSec === "number" && Number.isFinite(durationSec)
          ? Math.max(0, durationSec)
          : null,
      );

      const rect = timelineRightSide.current?.getBoundingClientRect();
      if (rect) {
        const inside =
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom;
        setIsPointerInsideTimeline((prev) => {
          if (prev === inside) {
            return prev;
          }
          return inside;
        });
      } else {
        setIsPointerInsideTimeline(false);
      }
    };

    const schedulePointerUpdate = (
      clientX: number,
      clientY: number,
      durationSec: number | undefined,
    ) => {
      cancelScheduledUpdate();
      animationFrame = window.requestAnimationFrame(() => {
        commitPointerUpdate(clientX, clientY, durationSec);
        animationFrame = null;
      });
    };

    const handleDragProgress = (event: DragEvent) => {
      const meta = getDragPreviewMeta();
      if (!meta) {
        resetGlobalPreview();
        return;
      }

      schedulePointerUpdate(event.clientX, event.clientY, meta.durationSec);
    };

    const handleDragEnd = () => {
      resetGlobalPreview();
    };

    window.addEventListener("drag", handleDragProgress);
    window.addEventListener("dragover", handleDragProgress);
    window.addEventListener("dragend", handleDragEnd);
    window.addEventListener("drop", handleDragEnd);

    return () => {
      cancelScheduledUpdate();
      window.removeEventListener("drag", handleDragProgress);
      window.removeEventListener("dragover", handleDragProgress);
      window.removeEventListener("dragend", handleDragEnd);
      window.removeEventListener("drop", handleDragEnd);
    };
  }, [context]);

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

      const fallbackStartFrame =
        context === "timeline" && timelineWidth !== null && visibleFrames > 0
          ? (() => {
              const rect = timelineRightSide.current?.getBoundingClientRect();
              const scrollLeft =
                timelineScrollContainerRef.current?.scrollLeft ?? 0;
              if (!rect) {
                return null;
              }

              const xWithin = e.clientX - rect.left + scrollLeft;
              const ratio = Math.max(0, Math.min(xWithin / timelineWidth, 1));
              return Math.round(ratio * visibleFrames);
            })()
          : null;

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
        const targetFrame = dropMetrics?.startFrame ?? fallbackStartFrame;
        if (typeof targetFrame === "number") {
          try {
            playerRef.current?.seekTo(targetFrame);
          } catch {
            // Ignore seek errors and fall back to current playhead
          }
        }
      }

      const state = stateAsRef.current;
      const tracks = state?.undoableState.tracks ?? [];
      const fpsState = state?.undoableState.fps ?? 30;
      const items = state?.undoableState.items || {};

      // Compute hovered track index for final insertion
      let insertionTrackIndex: number | null = null;
      let forceCreateNewTrack = false;
      if (context === "timeline") {
        if (dropMetrics) {
          insertionTrackIndex = dropMetrics.insertionTrackIndex;
          forceCreateNewTrack = dropMetrics.forceCreateNewTrack;
        } else {
          const scrollRect =
            timelineScrollContainerRef.current?.getBoundingClientRect();
          const scrollTop = timelineScrollContainerRef.current?.scrollTop ?? 0;
          if (scrollRect) {
            const yWithin = e.clientY - scrollRect.top + scrollTop;
            insertionTrackIndex = tracks.length === 0 ? 0 : tracks.length - 1;
            let acc = TIMELINE_TRACKS_TOP_PADDING;
            for (let i = 0; i < tracks.length; i++) {
              const h = getTrackLayoutHeight({
                track: tracks[i],
                items,
                trackIndex: i,
                tracks,
              });
              const bandEnd = acc + h + TRACK_DIVIDER_HEIGHT;
              if (yWithin < bandEnd) {
                insertionTrackIndex = i;
                break;
              }
              acc = bandEnd;
            }

            if (yWithin >= acc && tracks.length > 0) {
              insertionTrackIndex = tracks.length;
              forceCreateNewTrack = true;
            }
          }
        }
      }

      // Support remote asset drops via custom payload (media-tab, storyboard) or URI list
      const remotePayloadRaw = e.dataTransfer.getData(
        "application/x-remotion-remote-asset",
      );
      let remotePayload: {
        url: string;
        filename: string;
        databaseId?: number;
        startTime?: number;
        endTime?: number;
        durationSec?: number;
        trickplayUrl?: string | null;
      } | null = null;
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
              forceCreateNewTrack,
              commitToUndoStack: false,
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
                  dropMetrics?.startFrame ??
                  fallbackStartFrame ??
                  existingItem.from ??
                  0;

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
                        [itemId]: {
                          ...updatedItem,
                          from: targetStartFrame,
                        },
                      },
                    },
                  };
                }

                const mainTrackIndex = getMainTrackIndex(tracksWithItem);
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

                const itemsWithDrop: Record<string, EditorStarterItem> = {
                  ...state.undoableState.items,
                  [itemId]: {
                    ...updatedItem,
                    from: targetStartFrame,
                  },
                };
                const updatedTracks = tracksWithItem.map((track, idx) =>
                  idx === trackIndexContainingItem
                    ? { ...track, items: orderedIds }
                    : track,
                );

                if (trackIndexContainingItem !== mainTrackIndex) {
                  return {
                    ...state,
                    undoableState: {
                      ...state.undoableState,
                      tracks: updatedTracks,
                      items: itemsWithDrop,
                    },
                  };
                }

                const normalizedItems: Record<string, EditorStarterItem> = {
                  ...itemsWithDrop,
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
            forceCreateNewTrack,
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
            forceCreateNewTrack,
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
      visibleFrames,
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
            className="absolute overflow-hidden pointer-events-none"
            style={{
              left: timelinePreview.viewportLeft,
              top: timelinePreview.viewportTop,
              width: timelinePreview.viewportWidth,
              height: timelinePreview.viewportHeight,
            }}
          >
            <div
              className={`absolute inset-x-0 rounded-lg ${
                timelinePreview.isNewTrack
                  ? "border-dashed border border-sky-300/60 bg-sky-300/10 backdrop-blur-[1px]"
                  : ""
              }`}
              style={{
                top: timelinePreview.trackTop,
                height: timelinePreview.trackHeight,
              }}
            >
              {timelinePreview.isNewTrack ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-50/80">
                    New track
                  </span>
                </div>
              ) : null}
            </div>
            <div
              className="absolute rounded-md border-2 border-sky-400/80 bg-sky-400/15 shadow-[0_12px_28px_-14px_rgba(56,189,248,0.9)] backdrop-blur-[0.5px]"
              style={{
                top: timelinePreview.trackTop + 2,
                left: timelinePreview.clipLeft,
                width: Math.max(1, timelinePreview.clipWidth),
                height: Math.max(4, timelinePreview.trackHeight - 4),
              }}
            ></div>
          </div>
        </AbsoluteFill>
      ) : null}
      {context === "timeline" &&
      globalDragPointer &&
      !isPointerInsideTimeline ? (
        <div
          className="pointer-events-none fixed z-[1000]"
          style={{
            top: globalDragPointer.y + 12,
            left: globalDragPointer.x + 12,
          }}
        >
          <div className="flex min-w-[140px] items-center gap-2 rounded-xl border border-slate-600/60 bg-slate-900/95 px-3 py-2 text-xs font-medium text-white shadow-2xl shadow-black/40 backdrop-blur">
            <span className="flex h-6 w-6 items-center justify-center rounded-full border border-sky-400/70 bg-sky-500/40 text-base leading-none text-white">
              +
            </span>
            <div className="flex flex-col leading-tight">
              <span className="text-[11px] uppercase tracking-[0.2em] text-slate-200/90">
                Drop clip
              </span>
              {floatingDurationLabel ? (
                <span className="text-[12px] font-semibold text-white">
                  {floatingDurationLabel}
                </span>
              ) : (
                <span className="text-[12px] text-slate-200/80">
                  Drag into timeline
                </span>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
