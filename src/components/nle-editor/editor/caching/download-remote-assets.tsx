import { useEffect, useSyncExternalStore } from "react";
import { FEATURE_CACHE_ASSETS_LOCALLY } from "../flags";
import { useAssets } from "../utils/use-context";
import { getKeysCache, onKeysChanged } from "./indexeddb";
import { downloadToCacheOnce } from "./load-to-blob-url";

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

    for (const assetId of Object.keys(assets)) {
      const asset = assets[assetId];
      const isDownloaded = keys.includes(assetId);
      
      if (!isDownloaded) {
        // Skip downloading videos with HLS URLs - they stream instead
        if (asset.type === 'video' && asset.hlsUrl) {
          continue;
        }
        
        // Skip downloading audio - waveforms can use remote URLs directly
        if (asset.type === 'audio') {
          continue;
        }
        
        downloadToCacheOnce(asset, null);
      }
    }
  }, [assets, keys]);

  return null;
};
