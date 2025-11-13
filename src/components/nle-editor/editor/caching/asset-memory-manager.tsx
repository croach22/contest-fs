"use client";
import { useEffect, useRef } from "react";
import { useAssets } from "../utils/use-context";
import { releaseAsset, retainAsset } from "./load-to-blob-url";

/**
 * Component that manages blob URL lifecycle to prevent memory leaks.
 * Retains assets when they're added to the timeline, releases when removed.
 */
export const AssetMemoryManager: React.FC = () => {
  const { assets } = useAssets();
  const previousAssetIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    const currentAssetIds = new Set(Object.keys(assets));

    // Find new assets that were added
    for (const assetId of currentAssetIds) {
      if (!previousAssetIds.current.has(assetId)) {
        retainAsset(assetId);
      }
    }

    // Find assets that were removed
    for (const assetId of previousAssetIds.current) {
      if (!currentAssetIds.has(assetId)) {
        releaseAsset(assetId);
      }
    }

    previousAssetIds.current = currentAssetIds;
  }, [assets]);

  // Cleanup all assets on unmount
  useEffect(() => {
    return () => {
      for (const assetId of previousAssetIds.current) {
        releaseAsset(assetId);
      }
    };
  }, []);

  return null;
};

