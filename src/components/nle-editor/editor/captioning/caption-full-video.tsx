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

  // Get all video and audio items from all tracks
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

    // Sort by start time (from property)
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

    // Process all items and generate captions
    const captionResults: Array<{
      item: VideoItem | AudioItem;
      captions: Caption[];
      captionItemId: string;
    }> = [];

    for (const { item } of allMediaItems) {
      const asset = findAssetById(assets, item.assetId);
      if (!asset || (asset.type !== "audio" && asset.type !== "video")) {
        continue;
      }

      const key = assetKeyFor(asset.filename, asset.size);
      const transcriptionInfo = transcriptionMap.get(key) ?? null;
      const transcriptionItems = transcriptionInfo?.items ?? null;

      const captionItemId = generateRandomId();

      try {
        const captions = await getCaptions({
          setState,
          asset,
          transcriptionItems: transcriptionItems ?? undefined,
        });

        if (captions && captions.length > 0) {
          captionResults.push({
            item,
            captions,
            captionItemId,
          });
        }
      } catch (error) {
        console.error(
          `Failed to generate captions for item ${item.id}:`,
          error,
        );
      }
    }

    // Add all caption items to the timeline in a single state update
    setState({
      commitToUndoStack: true,
      update: (state) => {
        // Create caption assets and items
        const captionItemsById: Record<string, CaptionsItem> = {};
        const captionItemIds: string[] = [];
        let currentAssets = state.undoableState.assets;

        for (const { item, captions, captionItemId } of captionResults) {
          const startInSeconds = getAssetStartInSeconds(item);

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
              filename: `captions-${item.id}.srt`,
            });

          currentAssets = stateWithAsset.undoableState.assets;

          const captionItem = {
            type: "captions" as const,
            assetId: captionAsset.id,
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
            highlightColor: DEFAULT_HIGHLIGHT_COLOR,
            direction: "ltr" as const,
            pageDurationInMilliseconds: 2000,
            captionStartInSeconds: startInSeconds ?? 0,
            strokeWidth: 4,
            strokeColor: "black",
            maxLines: defaultMaxLines,
            fadeInDurationInSeconds: 0,
            fadeOutDurationInSeconds: 0,
          };

          captionItemsById[captionItemId] = captionItem;
          captionItemIds.push(captionItemId);
        }

        // Create a new caption track
        const captionTrack: TrackType = {
          id: generateRandomId(),
          items: captionItemIds,
          hidden: false,
          muted: false,
        };

        // Insert the caption track at the beginning (topmost)
        return {
          ...state,
          undoableState: {
            ...state.undoableState,
            tracks: [captionTrack, ...state.undoableState.tracks],
            assets: currentAssets,
            items: {
              ...state.undoableState.items,
              ...captionItemsById,
            },
          },
        };
      },
    });
  }, [allMediaItems, setState, compositionWidth, assets, transcriptionMap]);

  const hasAnyCaptioningInProgress = useMemo(() => {
    return allMediaItems.some(({ item }) => {
      const asset = findAssetById(assets, item.assetId);
      if (!asset) return false;

      const existingCaptioningTask = captionState.find(
        (task) => task.assetId === asset.id,
      );

      return (
        existingCaptioningTask &&
        (existingCaptioningTask.status.type === "extracting-audio" ||
          existingCaptioningTask.status.type === "uploading-audio" ||
          existingCaptioningTask.status.type === "captioning")
      );
    });
  }, [allMediaItems, assets, captionState]);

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
