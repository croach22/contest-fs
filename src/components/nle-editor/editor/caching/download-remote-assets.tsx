import { useEffect, useSyncExternalStore } from "react";
import { FEATURE_CACHE_ASSETS_LOCALLY } from "../flags";
import { useAssets } from "../utils/use-context";
import { getKeysCache, onKeysChanged } from "./indexeddb";
import { downloadToCacheOnce, isAssetCached } from "./load-to-blob-url";

const keysOnServer = () => null;

export const DownloadRemoteAssets: React.FC = () => {
  const keys = useSyncExternalStore(onKeysChanged, getKeysCache, keysOnServer);
  const { assets } = useAssets();

  useEffect(() => {
    if (!keys) {
      // IDB not yet loaded
      return;
    }

    if (!FEATURE_CACHE_ASSETS_LOCALLY) {
      return;
    }

    const stringKeys = keys.map((key) => String(key));
    for (const assetId of Object.keys(assets)) {
      const asset = assets[assetId];
      const alreadyCached = isAssetCached(stringKeys, asset);
      if (!alreadyCached) {
        downloadToCacheOnce(asset, null);
      }
    }
  }, [assets, keys]);

  return null;
};
