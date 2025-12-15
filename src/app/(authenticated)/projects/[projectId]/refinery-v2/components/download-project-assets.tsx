"use client";

import { useEffect, useMemo } from "react";

import { downloadToCacheOnce } from "@/components/nle-editor/editor/caching/load-to-blob-url";
import { EditorStarterAsset } from "@/components/nle-editor/editor/assets/assets";
import { FEATURE_CACHE_ASSETS_LOCALLY } from "@/components/nle-editor/editor/flags";
import { assetKeyFor } from "@/components/nle-editor/remotion/asset-key";
import { Asset } from "@/types/asset";
import { Project } from "@/types/project";

const pickDownloadUrl = (asset: Asset): string | null => {
  const variants = asset.variants ?? {};
  return (
    variants.p720?.video_url ||
    variants.full?.video_url ||
    variants.p1080?.video_url ||
    null
  );
};

const getDurationInSeconds = (asset: Asset): number => {
  const durationMs =
    asset.variants?.p720?.duration_in_ms ??
    asset.variants?.p1080?.duration_in_ms ??
    asset.variants?.p480?.duration_in_ms ??
    asset.video_duration_ms ??
    null;

  if (!durationMs) return 0;

  const parsed = Number(durationMs);
  return Number.isFinite(parsed) ? parsed / 1000 : 0;
};

const toEditorAsset = (asset: Asset): EditorStarterAsset | null => {
  const remoteUrl = pickDownloadUrl(asset);
  if (!remoteUrl) return null;

  const size = Number(asset.file_size_bytes) || 0;
  const filename = asset.filename || asset.display_name || `asset-${asset.id}`;
  const cacheId = assetKeyFor(asset.filename ?? filename, size);
  const mimeType = asset.file_type || "video/mp4";
  const durationInSeconds = getDurationInSeconds(asset);
  const waveformIndex = asset.variants?.waveform_index ?? null;
  const trickplayUrl = asset.variants?.hls?.trickplay?.video_url ?? null;
  const highResUrl = asset.variants?.p1080?.video_url ?? null;

  if (mimeType.startsWith("audio/")) {
    return {
      id: cacheId,
      filename,
      size,
      remoteUrl,
      remoteFileKey: "external",
      mimeType,
      type: "audio",
      durationInSeconds,
      waveformIndex,
    };
  }

  return {
    id: cacheId,
    filename,
    size,
    remoteUrl,
    remoteFileKey: "external",
    mimeType,
    type: "video",
    durationInSeconds,
    hasAudioTrack: true,
    width: 0,
    height: 0,
    trickplayUrl,
    highResUrl,
    waveformIndex,
  };
};

export const DownloadProjectAssets = ({ project }: { project: Project }) => {
  const downloadableAssets = useMemo(() => {
    const assets = project.project_assets ?? [];
    const byId: Record<string, EditorStarterAsset> = {};

    for (const projectAsset of assets) {
      const asset = projectAsset.photos;
      if (!asset) continue;

      const editorAsset = toEditorAsset(asset);
      if (!editorAsset) continue;

      byId[editorAsset.id] = editorAsset;
    }

    return Object.values(byId);
  }, [project.project_assets]);

  useEffect(() => {
    if (!FEATURE_CACHE_ASSETS_LOCALLY) {
      return;
    }

    for (const asset of downloadableAssets) {
      void downloadToCacheOnce(asset, null).catch((error) => {
        console.error("Failed to pre-download project asset", error);
      });
    }
  }, [downloadableAssets]);

  return null;
};
