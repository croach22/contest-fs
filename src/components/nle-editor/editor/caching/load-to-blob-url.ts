import { useSyncExternalStore } from "react";
import { AssetState, EditorStarterAsset } from "../assets/assets";
import { assetKeyFor } from "../../remotion/asset-key";
import { checkFileExists } from "../utils/assets";
import { cacheAssetLocally, deleteCachedAsset, getObject } from "./indexeddb";

const opens: Record<string, Promise<string | null>> = {};
let localUrls: Record<string, string> = {};
let downloadProgress: Record<string, number | null> = {};

let subscribeToChangeCallbacks: (() => void)[] = [];
let subscribeToDownloadProgressCallbacks: (() => void)[] = [];

export const getAssetCacheKeyCandidates = (
  asset: EditorStarterAsset,
): string[] => {
  const cacheKey = assetKeyFor(asset.filename, asset.size);
  if (cacheKey && cacheKey !== asset.id) {
    return [asset.id, cacheKey];
  }
  return [asset.id];
};

const getPrimaryCacheKey = (asset: EditorStarterAsset): string => {
  const cacheKey = assetKeyFor(asset.filename, asset.size);
  return cacheKey || asset.id;
};

const isKeyMatch = (key: IDBValidKey, candidate: string) => {
  return String(key) === candidate;
};

export const isAssetCached = (
  keys: IDBValidKey[],
  asset: EditorStarterAsset,
): boolean => {
  const candidates = getAssetCacheKeyCandidates(asset);
  return candidates.some((candidate) =>
    keys.some((key) => isKeyMatch(key, candidate)),
  );
};

const updateLocalUrls = (assetId: string, url: string) => {
  localUrls = { ...localUrls, [assetId]: url };
  subscribeToChangeCallbacks.forEach((fn) => fn());
};

const updateProgress = (cacheKey: string, assetId: string, value: number) => {
  downloadProgress = {
    ...downloadProgress,
    [cacheKey]: value,
    ...(cacheKey !== assetId ? { [assetId]: value } : {}),
  };
  subscribeToDownloadProgressCallbacks.forEach((fn) => fn());
};

const findCachedBlob = async (
  asset: EditorStarterAsset,
): Promise<{ blob: Blob; cacheKey: string } | null> => {
  const candidates = getAssetCacheKeyCandidates(asset);
  for (const candidate of candidates) {
    const blob = await getObject({ key: candidate });
    if (blob) {
      return { blob, cacheKey: candidate };
    }
  }

  return null;
};

const loadFromAssetToLocalUrl = async (asset: EditorStarterAsset) => {
  const cached = await findCachedBlob(asset);
  if (!cached) {
    return null;
  }

  const { blob, cacheKey } = cached;
  const url = URL.createObjectURL(blob);
  try {
    await fetch(url);
  } catch {
    await deleteCachedAsset({ assetId: cacheKey });
    URL.revokeObjectURL(url);
    return null;
  }

  // Store under both the provided assetId and the primary cache key so that
  // aliases (like filename+size) can reuse the same cached blob.
  updateLocalUrls(asset.id, url);
  const primaryCacheKey = getPrimaryCacheKey(asset);
  if (primaryCacheKey !== asset.id) {
    updateLocalUrls(primaryCacheKey, url);
  }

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
  cacheKey: string,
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
      updateProgress(cacheKey, asset.id, loadedBytes);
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
    assetId: cacheKey,
    value: new Blob([uint8Array], { type: asset.mimeType }),
  });
  updateProgress(cacheKey, asset.id, loadedBytes);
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

  const cacheKey = getPrimaryCacheKey(asset);

  if (downloads[cacheKey] !== undefined) {
    const existingProgress = downloadProgress[cacheKey];
    if (existingProgress !== undefined && existingProgress !== null) {
      updateProgress(cacheKey, asset.id, existingProgress);
    }
    return downloads[cacheKey];
  }

  downloads[cacheKey] = downloadToCache(asset, assetStatus, cacheKey);
  return downloads[cacheKey];
};
