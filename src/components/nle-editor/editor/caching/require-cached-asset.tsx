import { getRemotionEnvironment } from "remotion";
import { EditorStarterAsset } from "../assets/assets";
import { usePreferredLocalUrl } from "../utils/find-asset-by-id";
import { FEATURE_CACHE_ASSETS_LOCALLY } from "../flags";

// In preview, only load remote assets once, cache them and do all operations locally.
// (waveform, thumbnails, preview)
// When FEATURE_CACHE_ASSETS_LOCALLY is disabled, allows using remote URLs directly.
export const RequireCachedAsset = ({
  asset,
  children,
}: {
  asset: EditorStarterAsset;
  children: React.ReactNode;
}) => {
  if (getRemotionEnvironment().isRendering) {
    return children;
  }

  if (!FEATURE_CACHE_ASSETS_LOCALLY) {
    // When caching is disabled, just render children - assets will use remote URLs
    return children;
  }

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const url = usePreferredLocalUrl(asset);

  // Only wait for local blob URL when caching is enabled
  // If we have a remote URL, that means the asset isn't cached yet
  if (!url) {
    return null;
  }

  return children;
};
