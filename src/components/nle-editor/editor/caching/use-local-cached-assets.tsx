import React, { useEffect, useSyncExternalStore } from "react";
import { FEATURE_CACHE_ASSETS_LOCALLY } from "../flags";
import { useAssets } from "../utils/use-context";
import { getKeysCache, onKeysChanged } from "./indexeddb";
import { isAssetCached, loadToBlobUrlOnce } from "./load-to-blob-url";

const onServer = () => null;

export const UseLocalCachedAssets: React.FC = () => {
  const keys = useSyncExternalStore(onKeysChanged, getKeysCache, onServer);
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
      const isDownloaded = isAssetCached(stringKeys, asset);
      if (isDownloaded) {
        loadToBlobUrlOnce(asset);
      }
    }
  }, [assets, keys]);

  return null;
};
