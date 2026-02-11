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

    const photoIdToVideoItems = videoItems.reduce((map, videoItem) => {
      const asset = assets[videoItem.assetId];
      if (!asset) return map;

      const photoIdFromAssetId = parseInt(videoItem.assetId, 10);
      if (isNaN(photoIdFromAssetId)) return map;

      const existing = map.get(photoIdFromAssetId) || [];
      map.set(photoIdFromAssetId, [...existing, videoItem]);

      return map;
    }, new Map<number, VideoItem[]>());

    const sceneHighlights = new Map(
      scenes.map((scene) => {
        const uniquePhotoIds = new Set(
          (scene.scene_video_segments || []).map(
            (svs) => svs.video_segments.photo_id,
          ),
        );

        const matchingVideoItems = Array.from(uniquePhotoIds).flatMap(
          (photoId) => photoIdToVideoItems.get(photoId) || [],
        );

        return [scene.id, matchingVideoItems] as const;
      }),
    );

    return sceneHighlights;
  }, [items, assets, scenes]);
}
