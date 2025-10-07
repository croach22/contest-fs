import { useMemo } from "react";
import {
  useAllItems,
  useAssets,
} from "@/components/nle-editor/editor/utils/use-context";
import type { ProjectScene } from "@/types/scene";
import type { VideoItem } from "@/components/nle-editor/editor/items/video/video-item-type";

/**
 * Hook to determine which scenes have corresponding video items in the remotion state.
 * Maps between scene id and corresponding remotion video items.
 */
export function useRemotionHighlights(scenes: ProjectScene[]) {
  const { items } = useAllItems();
  const { assets } = useAssets();

  return useMemo(() => {
    const videoItems = Object.values(items).filter(
      (item): item is VideoItem => item.type === "video",
    );

    const photoIdToVideoItems = new Map<number, VideoItem[]>();

    videoItems.forEach((videoItem) => {
      const asset = assets[videoItem.assetId];
      if (!asset) return;

      const photoIdFromAssetId = parseInt(videoItem.assetId, 10);
      if (!isNaN(photoIdFromAssetId)) {
        const existing = photoIdToVideoItems.get(photoIdFromAssetId) || [];
        photoIdToVideoItems.set(photoIdFromAssetId, [...existing, videoItem]);
      }
    });

    const sceneHighlights = new Map<number, VideoItem[]>();

    scenes.forEach((scene) => {
      const matchingVideoItems: VideoItem[] = [];

      scene.scene_video_segments.forEach((svs) => {
        const photoId = svs.video_segments.photo_id;
        const videoItems = photoIdToVideoItems.get(photoId);

        if (videoItems && videoItems.length > 0) {
          matchingVideoItems.push(...videoItems);
        }
      });

      if (matchingVideoItems.length > 0) {
        sceneHighlights.set(scene.id, matchingVideoItems);
      }
    });

    return sceneHighlights;
  }, [items, assets, scenes]);
}
