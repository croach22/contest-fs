import { useSyncExternalStore } from "react";
import { AssetState, EditorStarterAsset } from "../assets/assets";
import { checkFileExists } from "../utils/assets";
import { cacheAssetLocally, deleteCachedAsset, getObject } from "./indexeddb";

const opens: Record<string, Promise<string | null>> = {};
let localUrls: Record<string, string> = {};
let downloadProgress: Record<string, number | null> = {};

let subscribeToChangeCallbacks: (() => void)[] = [];
let subscribeToDownloadProgressCallbacks: (() => void)[] = [];

export const isAssetCached = (
  keys: IDBValidKey[],
  asset: EditorStarterAsset,
): boolean => {
  return keys.some((key) => String(key) === asset.id);
};

const updateLocalUrls = (assetId: string, url: string) => {
  localUrls = { ...localUrls, [assetId]: url };
  subscribeToChangeCallbacks.forEach((fn) => fn());
};

const updateProgress = (assetId: string, value: number) => {
  downloadProgress = { ...downloadProgress, [assetId]: value };
  subscribeToDownloadProgressCallbacks.forEach((fn) => fn());
};

/**
 * Validates that a blob URL contains valid, playable media.
 * This catches format errors that would otherwise only surface during playback.
 */
const validateBlobPlayability = async (
  url: string,
  assetType: EditorStarterAsset["type"],
): Promise<boolean> => {
  // Only validate video and audio assets
  if (assetType !== "video" && assetType !== "audio") {
    return true;
  }

  return new Promise<boolean>((resolve) => {
    const testElement = document.createElement(
      assetType === "video" ? "video" : "audio",
    );
    let resolved = false;

    const cleanup = () => {
      testElement.src = "";
      testElement.load();
      testElement.remove();
    };

    testElement.onloadedmetadata = () => {
      if (!resolved) {
        resolved = true;
        cleanup();
        resolve(true);
      }
    };

    testElement.onerror = () => {
      if (!resolved) {
        resolved = true;
        cleanup();
        resolve(false);
      }
    };

    // Timeout after 5 seconds
    setTimeout(() => {
      if (!resolved) {
        resolved = true;
        cleanup();
        resolve(false);
      }
    }, 5000);

    testElement.src = url;
    testElement.load();
  });
};

const loadFromAssetToLocalUrl = async (asset: EditorStarterAsset) => {
  const blob = await getObject({ key: asset.id });
  if (!blob) {
    return null;
  }

  const url = URL.createObjectURL(blob);

  // Validate that the blob is actually playable before using it
  const isValid = await validateBlobPlayability(url, asset.type);
  if (!isValid) {
    console.warn(
      `Blob validation failed for asset ${asset.id}, deleting corrupted cache`,
    );
    await deleteCachedAsset({ assetId: asset.id });
    URL.revokeObjectURL(url);
    return null;
  }

  updateLocalUrls(asset.id, url);

  return url;
};

export const setLocalUrl = (assetId: string, url: string) => {
  localUrls = { ...localUrls, [assetId]: url };
  subscribeToChangeCallbacks.forEach((fn) => fn());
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

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    if (value) {
      chunks.push(value);
      loadedBytes += value.length;
      updateProgress(asset.id, loadedBytes);
    }
  }

  const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
  const uint8Array = new Uint8Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    uint8Array.set(chunk, offset);
    offset += chunk.length;
  }

  await cacheAssetLocally({
    assetId: asset.id,
    value: new Blob([uint8Array], { type: asset.mimeType }),
  });
  updateProgress(asset.id, loadedBytes);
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
