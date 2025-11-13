import { useSyncExternalStore } from "react";
import { AssetState, EditorStarterAsset } from "../assets/assets";
import { checkFileExists } from "../utils/assets";
import { cacheAssetLocally, deleteCachedAsset, getObject } from "./indexeddb";

const opens: Record<string, Promise<string | null>> = {};
let localUrls: Record<string, string> = {};
let downloadProgress: Record<string, number | null> = {};

let subscribeToChangeCallbacks: (() => void)[] = [];
let subscribeToDownloadProgressCallbacks: (() => void)[] = [];

// Track which assets are actively being used
const assetRefCounts: Record<string, number> = {};

const loadFromAssetToLocalUrl = async (asset: EditorStarterAsset) => {
  const blob = await getObject({ key: asset.id });
  const url = URL.createObjectURL(blob);
  try {
    await fetch(url);
  } catch {
    await deleteCachedAsset({ assetId: asset.id });
    URL.revokeObjectURL(url);
    return null;
  }

  localUrls = { ...localUrls, [asset.id]: url };
  subscribeToChangeCallbacks.forEach((fn) => fn());
  return url;
};

export const setLocalUrl = (assetId: string, url: string) => {
  localUrls = { ...localUrls, [assetId]: url };
  subscribeToChangeCallbacks.forEach((fn) => fn());
};

// Increment ref count when asset is used
export const retainAsset = (assetId: string) => {
  assetRefCounts[assetId] = (assetRefCounts[assetId] || 0) + 1;
};

// Decrement ref count and cleanup if no longer used
export const releaseAsset = (assetId: string) => {
  if (!assetRefCounts[assetId]) return;
  
  assetRefCounts[assetId] -= 1;
  
  if (assetRefCounts[assetId] <= 0) {
    delete assetRefCounts[assetId];
    
    // Revoke blob URL to free memory
    const url = localUrls[assetId];
    if (url) {
      URL.revokeObjectURL(url);
      const { [assetId]: removed, ...rest } = localUrls;
      localUrls = rest;
      subscribeToChangeCallbacks.forEach((fn) => fn());
    }
    
    // Clear other caches
    delete opens[assetId];
    delete downloadProgress[assetId];
  }
};

export const loadToBlobUrlOnce = (asset: EditorStarterAsset) => {
  if (opens[asset.id] !== undefined) {
    return opens[asset.id];
  }

  if (localUrls[asset.id]) {
    return Promise.resolve();
  }

  if (!asset.remoteUrl && asset.type === "caption") {
    return Promise.resolve();
  }

  opens[asset.id] = loadFromAssetToLocalUrl(asset);
  return opens[asset.id];
};

const getLocalUrls = () => {
  return localUrls;
};

export const useLocalUrls = () => {
  return useSyncExternalStore(
    (cb) => {
      subscribeToChangeCallbacks.push(cb);

      return () => {
        subscribeToChangeCallbacks = subscribeToChangeCallbacks.filter(
          (fn) => fn !== cb,
        );
      };
    },
    getLocalUrls,
    getLocalUrls,
  );
};

export const useDownloadProgress = (assetId: string) => {
  return useSyncExternalStore(
    (cb) => {
      subscribeToDownloadProgressCallbacks.push(cb);

      return () => {
        subscribeToDownloadProgressCallbacks =
          subscribeToDownloadProgressCallbacks.filter((fn) => fn !== cb);
      };
    },
    () => downloadProgress[assetId],
  );
};

const downloadProgressesOnServer: Record<string, number | null> = {};

const getDownloadProgressesOnServer = () => {
  return downloadProgressesOnServer;
};

export const useDownloadProgresses = () => {
  return useSyncExternalStore(
    (cb) => {
      subscribeToDownloadProgressCallbacks.push(cb);

      return () => {
        subscribeToDownloadProgressCallbacks =
          subscribeToDownloadProgressCallbacks.filter((fn) => fn !== cb);
      };
    },
    () => downloadProgress,
    getDownloadProgressesOnServer,
  );
};

const downloads: Record<string, Promise<void>> = {};

const downloadToCache = async (
  asset: EditorStarterAsset,
  assetStatus: AssetState | null,
): Promise<void> => {
  if (!asset.remoteUrl) {
    throw new Error("Asset has no remote URL");
  }

  // Check if upload is complete before attempting download
  if (assetStatus && assetStatus.type !== "uploaded") {
    throw new Error("Cannot download asset: upload not complete");
  }

  // If no status provided, check if file exists at remote URL
  if (!assetStatus) {
    const fileExists = await checkFileExists(asset.remoteUrl);
    if (!fileExists) {
      throw new Error("Cannot download asset: file not found at remote URL");
    }
  }

  const response = await fetch(asset.remoteUrl);

  if (!response.body) {
    // Fallback to original method if body is not available (older browsers)
    const blob = await response.blob();
    await cacheAssetLocally({ assetId: asset.id, value: blob });
    return;
  }

  const reader = response.body.getReader();
  let loadedBytes = 0;
  const chunks: Uint8Array[] = [];

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      if (value) {
        chunks.push(value);
        loadedBytes += value.length;
        downloadProgress = { ...downloadProgress, [asset.id]: loadedBytes };

        subscribeToDownloadProgressCallbacks.forEach((fn) => fn());
      }
    }

    // Create blob directly from chunks to avoid doubling memory
    const blob = new Blob(chunks, { type: asset.mimeType });
    
    await cacheAssetLocally({
      assetId: asset.id,
      value: blob,
    });
  } finally {
    // Clear chunks array immediately to free memory
    chunks.length = 0;
  }
  subscribeToDownloadProgressCallbacks.forEach((fn) => fn());
};

export const downloadToCacheOnce = (
  asset: EditorStarterAsset,
  assetStatus: AssetState | null,
): Promise<void> => {
  if (localUrls[asset.id]) {
    return Promise.resolve();
  }

  if (!asset.remoteUrl && asset.type === "caption") {
    return Promise.resolve();
  }

  if (downloads[asset.id] !== undefined) {
    return downloads[asset.id];
  }

  downloads[asset.id] = downloadToCache(asset, assetStatus);
  return downloads[asset.id];
};
