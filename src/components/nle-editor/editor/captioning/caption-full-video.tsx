import React, { useCallback, useMemo } from "react";
import { Caption } from "@remotion/captions";
import { taskIndicatorRef } from "../action-row/tasks-indicator/tasks-indicator";
import { TextButton } from "../action-row/text-button";
import { getAssetStartInSeconds } from "../assets/utils";
import { InspectorLabel } from "../inspector/components/inspector-label";
import { InspectorSection } from "../inspector/components/inspector-section";
import { AudioItem } from "../items/audio/audio-item-type";
import { CaptionsItem } from "../items/captions/captions-item-type";
import { VideoItem } from "../items/video/video-item-type";
import { addCaptionAsset } from "../state/actions/add-caption-asset";
import { TrackType } from "../state/types";
import { generateRandomId } from "../utils/generate-random-id";
import {
  useAllItems,
  useAssets,
  useCaptionState,
  useDimensions,
  useTracks,
  useWriteContext,
} from "../utils/use-context";
import { getCaptions } from "./caption-state";
import { useTranscriptionMap } from "./transcription-map-context";
import { assetKeyFor } from "@/components/nle-editor/remotion/asset-key";
import { findAssetById } from "../utils/find-asset-by-id";

const DEFAULT_HIGHLIGHT_COLOR = "#39E508";

export const CaptionFullVideoSection: React.FC = () => {
  const captionState = useCaptionState();
  const { setState } = useWriteContext();
  const { tracks } = useTracks();
  const { compositionWidth } = useDimensions();
  const { assets } = useAssets();
  const { items } = useAllItems();

  const transcriptionMap = useTranscriptionMap();

  const allMediaItems = useMemo(() => {
    const mediaItems: Array<{
      item: VideoItem | AudioItem;
      trackIndex: number;
    }> = [];

    tracks.forEach((track, trackIndex) => {
      track.items.forEach((itemId) => {
        const item = items[itemId];
        if (item && (item.type === "video" || item.type === "audio")) {
          mediaItems.push({ item, trackIndex });
        }
      });
    });

    return mediaItems.sort((a, b) => a.item.from - b.item.from);
  }, [tracks, items]);

  const captionAllItems = useCallback(async () => {
    if (allMediaItems.length === 0) {
      return;
    }

    const defaultLineHeight = 1.2;
    const defaultLetterSpacing = 0;
    const defaultFontSize = 80;
    const defaultMaxLines = 2;
    const width = Math.min(compositionWidth, 900) - 40;

    const assetIds = new Set(allMediaItems.map(({ item }) => item.assetId));
    const captionsByAssetId = new Map<string, Caption[]>();

    const taskId = generateRandomId();
    setState({
      commitToUndoStack: false,
      update: (state) => ({
        ...state,
        captioningTasks: [
          ...state.captioningTasks,
          {
            id: taskId,
            type: "captioning",
            totalAssets: assetIds.size,
            processedAssets: 0,
            status: { type: "captioning" },
            startedAt: Date.now(),
          },
        ],
      }),
    });

    taskIndicatorRef.current?.open();

    let processedCount = 0;
    for (const assetId of assetIds) {
      const asset = findAssetById(assets, assetId);
      if (!asset || (asset.type !== "audio" && asset.type !== "video")) {
        continue;
      }

      const key = assetKeyFor(asset.filename, asset.size);
      const transcriptionInfo = transcriptionMap.get(key) ?? null;
      const captionItems = transcriptionInfo?.items ?? null;

      try {
        const captions = await getCaptions({
          setState,
          asset,
          captions: captionItems ?? undefined,
        });

        if (captions && captions.length > 0) {
          captionsByAssetId.set(assetId, captions);
        }

        processedCount++;

        // Update progress
        setState({
          commitToUndoStack: false,
          update: (state) => ({
            ...state,
            captioningTasks: state.captioningTasks.map((task) =>
              task.id === taskId && task.type === "captioning"
                ? { ...task, processedAssets: processedCount }
                : task,
            ),
          }),
        });
      } catch (error) {
        console.error(
          `Failed to generate captions for asset ${assetId}:`,
          error,
        );
        processedCount++;
      }
    }

    // Create caption results for all items using cached captions
    const captionResults: Array<{
      item: VideoItem | AudioItem;
      captions: Caption[];
      captionItemId: string;
    }> = [];

    for (const { item } of allMediaItems) {
      const captions = captionsByAssetId.get(item.assetId);
      if (captions && captions.length > 0) {
        captionResults.push({
          item,
          captions,
          captionItemId: generateRandomId(),
        });
      }
    }

    setState({
      commitToUndoStack: true,
      update: (state) => {
        const captionItemsById: Record<string, CaptionsItem> = {};
        const captionItemIds: string[] = [];
        let currentAssets = state.undoableState.assets;

        const captionAssetIdBySourceAssetId = new Map<string, string>();

        for (const [assetId, captions] of captionsByAssetId.entries()) {
          const existingCaptionAsset = Object.values(currentAssets).find(
            (asset) =>
              asset.type === "caption" &&
              asset.filename === `captions-${assetId}.srt`,
          );

          if (existingCaptionAsset) {
            // Reuse existing caption asset
            captionAssetIdBySourceAssetId.set(assetId, existingCaptionAsset.id);
          } else {
            const { state: stateWithAsset, asset: captionAsset } =
              addCaptionAsset({
                state: {
                  ...state,
                  undoableState: {
                    ...state.undoableState,
                    assets: currentAssets,
                  },
                },
                captions,
                filename: `captions-${assetId}.srt`,
              });

            currentAssets = stateWithAsset.undoableState.assets;
            captionAssetIdBySourceAssetId.set(assetId, captionAsset.id);
          }
        }

        for (const { item, captionItemId } of captionResults) {
          const startInSeconds = getAssetStartInSeconds(item);
          const captionAssetId = captionAssetIdBySourceAssetId.get(
            item.assetId,
          );

          if (!captionAssetId) {
            continue;
          }

          const captionItem = {
            type: "captions" as const,
            assetId: captionAssetId,
            durationInFrames: item.durationInFrames,
            from: item.from,
            height: defaultFontSize * defaultLineHeight * defaultMaxLines,
            id: captionItemId,
            isDraggingInTimeline: false,
            left: (state.undoableState.compositionWidth - width) / 2,
            top: state.undoableState.compositionHeight / 2 + 150,
            width: width,
            opacity: 1,
            fontFamily: "TikTok Sans",
            fontStyle: {
              variant: "normal",
              weight: "600",
            },
            rotation: 0,
            lineHeight: defaultLineHeight,
            letterSpacing: defaultLetterSpacing,
            fontSize: defaultFontSize,
            align: "center" as const,
            color: "white",
            backgroundColor: "#000000",
            backgroundOpacity: 0,
            highlightColor: DEFAULT_HIGHLIGHT_COLOR,
            direction: "ltr" as const,
            pageDurationInMilliseconds: 2000,
            captionStartInSeconds: startInSeconds ?? 0,
            strokeWidth: 4,
            strokeColor: "black",
            shadowColor: "#000000",
            shadowOpacity: 0,
            shadowBlur: 0,
            shadowOffsetX: 0,
            shadowOffsetY: 0,
            maxLines: defaultMaxLines,
            fadeInDurationInSeconds: 0,
            fadeOutDurationInSeconds: 0,
          };

          captionItemsById[captionItemId] = captionItem;
          captionItemIds.push(captionItemId);
        }

        const captionTrack: TrackType = {
          id: generateRandomId(),
          items: captionItemIds,
          hidden: false,
          muted: false,
        };

        const newTracks =
          captionItemIds.length > 0
            ? [captionTrack, ...state.undoableState.tracks]
            : state.undoableState.tracks;

        return {
          ...state,
          undoableState: {
            ...state.undoableState,
            tracks: newTracks,
            assets: currentAssets,
            items: {
              ...state.undoableState.items,
              ...captionItemsById,
            },
          },
        };
      },
    });

    setState({
      commitToUndoStack: false,
      update: (state) => ({
        ...state,
        captioningTasks: state.captioningTasks.map((task) =>
          task.id === taskId && task.type === "captioning"
            ? {
                ...task,
                status: {
                  type: "done" as const,
                  captions: [],
                  doneAt: Date.now(),
                  captionItemId: "",
                },
              }
            : task,
        ),
      }),
    });
  }, [allMediaItems, setState, compositionWidth, assets, transcriptionMap]);

  const hasAnyCaptioningInProgress = useMemo(() => {
    return captionState.some((task) => task.status.type === "captioning");
  }, [captionState]);

  if (allMediaItems.length === 0) {
    return (
      <InspectorSection>
        <InspectorLabel>Caption Full Video</InspectorLabel>
        <div className="h-2"></div>
        <div className="mb-2 text-xs text-neutral-400">
          No video or audio items found
        </div>
      </InspectorSection>
    );
  }

  return (
    <InspectorSection>
      <InspectorLabel>Caption Full Video</InspectorLabel>
      <div className="h-2"></div>
      <div className="mb-2 text-xs text-neutral-400">
        Generate captions for all {allMediaItems.length} media{" "}
        {allMediaItems.length === 1 ? "item" : "items"} on the timeline
      </div>

      <TextButton
        onClick={captionAllItems}
        disabled={hasAnyCaptioningInProgress}
      >
        {hasAnyCaptioningInProgress
          ? "Generating captions..."
          : "Caption all items"}
      </TextButton>
    </InspectorSection>
  );
};
