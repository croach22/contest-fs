"use client";

import { useEffect, useMemo } from "react";

import { downloadToCacheOnce } from "@/components/nle-editor/editor/caching/load-to-blob-url";
import { EditorStarterAsset } from "@/components/nle-editor/editor/assets/assets";
import { FEATURE_CACHE_ASSETS_LOCALLY } from "@/components/nle-editor/editor/flags";
import { Asset } from "@/types/asset";
import { Project } from "@/types/project";
import {
  getAssetDurationSeconds,
  getAssetMediaKind,
  getPreferredMediaUrl,
} from "@/lib/media-asset";

const pickDownloadUrl = (asset: Asset): string | null => {
  const mediaKind = getAssetMediaKind(asset.file_type, asset.variants);
  if (mediaKind === "image") {
    return getPreferredMediaUrl(asset.variants, "image");
  }
  if (mediaKind === "audio") {
    return getPreferredMediaUrl(asset.variants, "audio");
  }
  return getPreferredMediaUrl(asset.variants, "video");
};

const getDurationInSeconds = (asset: Asset): number => {
  return getAssetDurationSeconds(asset);
};

const toEditorAsset = (asset: Asset): EditorStarterAsset | null => {
  const remoteUrl = pickDownloadUrl(asset);
  if (!remoteUrl) return null;

  const size = Number(asset.file_size_bytes) || 0;
  const filename = asset.filename || asset.display_name || `asset-${asset.id}`;
  const cacheId = String(asset.id);
  const mimeType = asset.file_type || "video/mp4";
  const durationInSeconds = getDurationInSeconds(asset);
  const waveformIndex = asset.variants?.waveform_index ?? null;
  const trickplayUrl = asset.variants?.hls?.trickplay?.video_url ?? null;
  const highResUrl = asset.variants?.p1080?.video_url ?? null;

  const mediaKind = getAssetMediaKind(mimeType, asset.variants);

  if (mediaKind === "image") {
    return {
      id: cacheId,
      filename,
      size,
      remoteUrl,
      remoteFileKey: "external",
      mimeType: mimeType || "image/jpeg",
      type: "image",
      width: asset.variants?.image?.width ?? 1080,
      height: asset.variants?.image?.height ?? 1920,
    };
  }

  if (mediaKind === "audio") {
    return {
      id: cacheId,
      filename,
      size,
      remoteUrl,
      remoteFileKey: "external",
      mimeType: mimeType || "audio/mpeg",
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
