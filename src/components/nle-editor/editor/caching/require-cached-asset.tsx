import { getRemotionEnvironment } from "remotion";
import { EditorStarterAsset } from "../assets/assets";
import { usePreferredLocalUrl } from "../utils/find-asset-by-id";

// In preview, prefer local cached assets but allow remote URLs as fallback.
// With HLS streaming, videos can play directly from remote URLs without caching.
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

  // eslint-disable-next-line react-hooks/rules-of-hooks
  const url = usePreferredLocalUrl(asset);

  // usePreferredLocalUrl throws if neither local nor remote URL exists
  // So if we get here, we have a valid URL (local or remote)
  if (!url) {
    return null;
  }

  return children;
};
