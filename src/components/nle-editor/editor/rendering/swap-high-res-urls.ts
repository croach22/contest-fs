import { EditorStarterAsset, VideoAsset } from "../assets/assets";

/**
 * Swaps 720p URLs for 1080p URLs in video assets for high-quality export.
 * This function creates a deep copy of the assets object and replaces the
 * remoteUrl with highResUrl where available.
 */
export const swapToHighResUrls = (
  assets: Record<string, EditorStarterAsset>,
): Record<string, EditorStarterAsset> => {
  const swappedAssets: Record<string, EditorStarterAsset> = {};

  for (const [id, asset] of Object.entries(assets)) {
    const highResUrl = (asset as VideoAsset).highResUrl;
    if (asset.type === "video" && highResUrl != null) {
      const videoAsset = asset as VideoAsset;
      swappedAssets[id] = {
        ...videoAsset,
        remoteUrl: highResUrl,
      };
    } else {
      swappedAssets[id] = asset;
    }
  }

  return swappedAssets;
};
