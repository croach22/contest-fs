import { PlayerRef } from "@remotion/player";
import React, {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
import {
  applyMagneticReorder,
  getMainTrackIndex,
} from "./utils/magnetic-timeline";
import { generateRandomId } from "./utils/generate-random-id";
import {
  clearDragPreviewMeta,
  getDragPreviewMeta,
} from "@/lib/drag-preview-meta";
import {
  DragPreviewState,
  useDragPreviewSetter,
} from "./timeline/drag-preview-provider";
import { getTimelineTracksStartOffset } from "./utils/track-layout";
import {
  AssetImageDimensions,
  AssetMediaKind,
  DEFAULT_IMAGE_DURATION_SEC,
} from "@/lib/media-asset";

const DEFAULT_REMOTE_DURATION_SEC = DEFAULT_IMAGE_DURATION_SEC;
const DIVIDER_DROP_ZONE_EXPANSION = 16;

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

const buildExternalPreviewFromMetrics = ({
  dropMetrics,
  tracksLength,
  previewId,
}: {
  dropMetrics: TimelineDropMetrics | null;
  tracksLength: number;
  previewId: string;
}): DragPreviewState | null => {
  if (!dropMetrics) {
    return null;
  }

  let trackInsertions: DragPreviewState["trackInsertions"] = null;
  if (dropMetrics.forceCreateNewTrack) {
    if (tracksLength <= 0 || dropMetrics.insertionTrackIndex <= 0) {
      trackInsertions = { type: "top", count: 1 };
    } else if (dropMetrics.insertionTrackIndex >= tracksLength) {
      trackInsertions = { type: "bottom", count: 1 };
    } else {
      trackInsertions = {
        type: "between",
        trackIndex: dropMetrics.insertionTrackIndex,
        count: 1,
      };
    }
  }

  return {
    positions: [
      {
        id: previewId,
        trackIndex: dropMetrics.insertionTrackIndex,
        from: dropMetrics.startFrame,
        durationInFrames: dropMetrics.durationFrames,
      },
    ],
    trackInsertions,
    itemsBeingDragged: [previewId],
    snapPoint: null,
  };
};

type TimelineDropMetrics = {
  startFrame: number;
  durationFrames: number;
  insertionTrackIndex: number;
  forceCreateNewTrack: boolean;
};

type RemotePayload = {
  url: string;
  filename: string;
  databaseId?: number;
  startTime?: number;
  endTime?: number;
  durationSec?: number;
  mediaKind?: AssetMediaKind;
  imageDimensions?: AssetImageDimensions | null;
  trickplayUrl?: string | null;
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

  const [lastDurationFrames, setLastDurationFrames] = useState<number | null>(
    null,
  );
  const externalPreviewIdRef = useRef<string | null>(null);
  if (externalPreviewIdRef.current === null) {
    externalPreviewIdRef.current = `external-preview-${generateRandomId()}`;
  }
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

  const parseRemotePayload = useCallback(
    (dataTransfer: DataTransfer): RemotePayload | null => {
      const remotePayloadRaw = dataTransfer.getData(
        "application/x-remotion-remote-asset",
      );
      if (!remotePayloadRaw) {
        return null;
      }

      try {
        return JSON.parse(remotePayloadRaw) as RemotePayload;
      } catch {
        return null;
      }
    },
    [],
  );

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

      if (!scrollContainer || !timelineRect) {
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

      const yWithin =
        event.clientY - timelineRect.top + scrollTop - TICKS_HEIGHT;
      const hasTracks = tracks.length > 0;
      const mainTrackIndex = getMainTrackIndex(tracks);

      const trackMetrics: Array<{
        index: number;
        top: number;
        bottom: number;
        dividerBottom: number;
      }> = [];
      const startOffset = getTimelineTracksStartOffset({ tracks, items });
      let offset = startOffset;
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
          bottom,
          dividerBottom,
        });
        offset = dividerBottom;
      }

      let insertionTrackIndex = hasTracks ? mainTrackIndex : 0;
      let forceCreateNewTrack = !hasTracks;

      if (hasTracks) {
        let resolved = false;
        const firstTrackTop = trackMetrics[0]?.top ?? startOffset;

        if (yWithin < firstTrackTop + DIVIDER_DROP_ZONE_EXPANSION) {
          insertionTrackIndex = 0;
          forceCreateNewTrack = true;
          resolved = true;
        }

        if (!resolved) {
          for (const metric of trackMetrics) {
            const dividerZoneStart =
              metric.bottom - DIVIDER_DROP_ZONE_EXPANSION;
            const dividerZoneEnd =
              metric.dividerBottom + DIVIDER_DROP_ZONE_EXPANSION;
            if (
              yWithin >= dividerZoneStart &&
              yWithin < dividerZoneEnd &&
              metric.index < mainTrackIndex
            ) {
              const insertIndex = metric.index + 1;
              insertionTrackIndex = insertIndex;
              forceCreateNewTrack = true;
              resolved = true;
              break;
            }

            if (yWithin >= metric.top && yWithin < metric.bottom) {
              insertionTrackIndex = metric.index;
              forceCreateNewTrack = false;
              resolved = true;
              break;
            }
          }
        }

        if (!resolved && trackMetrics[mainTrackIndex]) {
          insertionTrackIndex = trackMetrics[mainTrackIndex].index;
          forceCreateNewTrack = false;
        }
      }

      let startFrame = pointerFrame;
      if (!forceCreateNewTrack && insertionTrackIndex === mainTrackIndex) {
        const targetTrack = tracks[mainTrackIndex];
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

      return {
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
      setDragPreview(null);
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

      const clientX = event.clientX || event.pageX;
      const clientY = event.clientY || event.pageY;
      if (clientX === 0 && clientY === 0) {
        return;
      }

      schedulePointerUpdate(clientX, clientY, meta.durationSec);
    };

    const handleDragEnd = () => {
      resetGlobalPreview();
    };

    window.addEventListener("dragover", handleDragProgress);
    window.addEventListener("dragend", handleDragEnd);
    window.addEventListener("drop", handleDragEnd);
    window.addEventListener("dragleave", handleDragEnd);

    return () => {
      cancelScheduledUpdate();
      window.removeEventListener("dragover", handleDragProgress);
      window.removeEventListener("dragend", handleDragEnd);
      window.removeEventListener("drop", handleDragEnd);
      window.removeEventListener("dragleave", handleDragEnd);
    };
  }, [context, setDragPreview]);

  const onDragOver: React.DragEventHandler = useCallback(
    (e) => {
      if (!FEATURE_DROP_ASSETS_ON_TIMELINE && context === "timeline") {
        return;
      }

      if (!FEATURE_DROP_ASSETS_ON_CANVAS && context === "canvas") {
        return;
      }

      if (context === "timeline") {
        const remotePayload = parseRemotePayload(e.dataTransfer);
        const hasExternalMeta = Boolean(remotePayload || getDragPreviewMeta());
        if (!hasExternalMeta) {
          setDragPreview(null);
          return;
        }

        const timelineRect = timelineRightSide.current?.getBoundingClientRect();
        if (
          timelineRect &&
          (e.clientX < timelineRect.left ||
            e.clientX > timelineRect.right ||
            e.clientY < timelineRect.top ||
            e.clientY > timelineRect.bottom)
        ) {
          setDragPreview(null);
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = "copy";
          return;
        }

        const previewId = externalPreviewIdRef.current ?? "external-preview";
        const dropMetrics = computeTimelineDropMetrics(e);
        const tracksLength =
          stateAsRef.current?.undoableState.tracks.length ?? 0;
        const preview = buildExternalPreviewFromMetrics({
          dropMetrics,
          tracksLength,
          previewId,
        });
        setDragPreview(preview);
      }

      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "copy";
    },
    [
      context,
      parseRemotePayload,
      computeTimelineDropMetrics,
      setDragPreview,
      stateAsRef,
    ],
  );

  const handleDragLeave: React.DragEventHandler = useCallback(
    (event) => {
      const related = event.relatedTarget as Node | null;
      if (related && event.currentTarget.contains(related)) {
        return;
      }

      setDragPreview(null);
    },
    [setDragPreview],
  );

  const onDrop: React.DragEventHandler = useCallback(
    async (e) => {
      e.preventDefault();

      const dropMetrics =
        context === "timeline" ? computeTimelineDropMetrics(e) : null;
      const remotePayload = parseRemotePayload(e.dataTransfer);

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

      const cleanup = () => {
        clearDragPreviewMeta();
        setLastDurationFrames(null);
        setDragPreview(null);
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
            const yWithin =
              e.clientY - scrollRect.top + scrollTop - TICKS_HEIGHT;
            insertionTrackIndex = tracks.length === 0 ? 0 : tracks.length - 1;
            let acc = getTimelineTracksStartOffset({ tracks, items });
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
          }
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
                mediaKind: remotePayload.mediaKind,
                imageDimensions: remotePayload.imageDimensions ?? null,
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
                if (!existingItem) {
                  return state;
                }

                let updatedItem = existingItem;
                const payloadDurationSec =
                  typeof remotePayload?.durationSec === "number" &&
                  Number.isFinite(remotePayload.durationSec) &&
                  remotePayload.durationSec > 0
                    ? remotePayload.durationSec
                    : null;
                const payloadStartSec =
                  typeof remotePayload?.startTime === "number" &&
                  Number.isFinite(remotePayload.startTime) &&
                  remotePayload.startTime >= 0
                    ? remotePayload.startTime
                    : null;
                const payloadEndSec =
                  typeof remotePayload?.endTime === "number" &&
                  Number.isFinite(remotePayload.endTime) &&
                  remotePayload.endTime > 0
                    ? remotePayload.endTime
                    : null;

                if (existingItem.type === "video") {
                  const resolvedDurationSec =
                    payloadStartSec !== null &&
                    payloadEndSec !== null &&
                    payloadEndSec > payloadStartSec
                      ? payloadEndSec - payloadStartSec
                      : payloadDurationSec;

                  if (resolvedDurationSec !== null) {
                    updatedItem = {
                      ...existingItem,
                      videoStartFromInSeconds: payloadStartSec ?? 0,
                      durationInFrames: Math.max(
                        1,
                        Math.round(resolvedDurationSec * fpsState),
                      ),
                    };
                  }
                } else if (existingItem.type === "audio") {
                  const resolvedDurationSec =
                    payloadStartSec !== null &&
                    payloadEndSec !== null &&
                    payloadEndSec > payloadStartSec
                      ? payloadEndSec - payloadStartSec
                      : payloadDurationSec;

                  if (resolvedDurationSec !== null) {
                    updatedItem = {
                      ...existingItem,
                      audioStartFromInSeconds: payloadStartSec ?? 0,
                      durationInFrames: Math.max(
                        1,
                        Math.round(resolvedDurationSec * fpsState),
                      ),
                    };
                  }
                } else if (
                  existingItem.type === "image" &&
                  payloadDurationSec !== null
                ) {
                  updatedItem = {
                    ...existingItem,
                    durationInFrames: Math.max(
                      1,
                      Math.round(payloadDurationSec * fpsState),
                    ),
                  };
                }

                const targetStartFrame =
                  dropMetrics?.startFrame ??
                  fallbackStartFrame ??
                  existingItem.from ??
                  0;

                let itemsWithUpdate: Record<string, EditorStarterItem> = {
                  ...state.undoableState.items,
                  [itemId]: {
                    ...updatedItem,
                    from: targetStartFrame,
                  },
                };
                const updatedAssetId =
                  "assetId" in existingItem ? existingItem.assetId : null;
                const nextAssetStatus = updatedAssetId
                  ? {
                      ...state.assetStatus,
                      [updatedAssetId]: {
                        type: "uploaded" as const,
                      },
                    }
                  : state.assetStatus;

                let nextState = {
                  ...state,
                  undoableState: {
                    ...state.undoableState,
                    items: itemsWithUpdate,
                  },
                  assetStatus: nextAssetStatus,
                  selectedItems: [itemId],
                };

                const mainTrackIndex = getMainTrackIndex(
                  state.undoableState.tracks,
                );

                if (
                  insertionTrackIndex === mainTrackIndex &&
                  !forceCreateNewTrack
                ) {
                  const primaryTrack =
                    state.undoableState.tracks[mainTrackIndex] ?? null;
                  if (primaryTrack) {
                    const orderedIds = primaryTrack.items
                      .filter((trackItemId) => trackItemId !== itemId)
                      .sort(
                        (a, b) =>
                          (itemsWithUpdate[a]?.from ?? 0) -
                          (itemsWithUpdate[b]?.from ?? 0),
                      );

                    const insertIndex = orderedIds.findIndex((trackItemId) => {
                      const trackItem = itemsWithUpdate[trackItemId];
                      return trackItem
                        ? trackItem.from >= targetStartFrame
                        : false;
                    });

                    const nextOrder =
                      insertIndex === -1
                        ? [...orderedIds, itemId]
                        : [
                            ...orderedIds.slice(0, insertIndex),
                            itemId,
                            ...orderedIds.slice(insertIndex),
                          ];

                    let cursor = 0;
                    const reflowedItems = { ...itemsWithUpdate };
                    for (const id of nextOrder) {
                      const item = reflowedItems[id];
                      if (!item) {
                        continue;
                      }
                      reflowedItems[id] = {
                        ...item,
                        from: cursor,
                      };
                      cursor += item.durationInFrames;
                    }

                    itemsWithUpdate = reflowedItems;
                    const tracksWithOrder = state.undoableState.tracks.map(
                      (track, idx) =>
                        idx === mainTrackIndex
                          ? { ...track, items: nextOrder }
                          : track,
                    );

                    nextState = {
                      ...nextState,
                      undoableState: {
                        ...nextState.undoableState,
                        items: itemsWithUpdate,
                        tracks: tracksWithOrder,
                      },
                    };
                  }
                }

                return applyMagneticReorder({
                  previousState: state,
                  nextState,
                });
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
      compositionHeight,
      compositionWidth,
      context,
      computeTimelineDropMetrics,
      parseRemotePayload,
      playerRef,
      previewSize.size,
      size,
      timelineWriteContext,
      stateAsRef,
      timelineWidth,
      visibleFrames,
      setLastDurationFrames,
      setDragPreview,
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
    <AbsoluteFill
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragLeave={handleDragLeave}
      style={style}
    >
      {children}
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
