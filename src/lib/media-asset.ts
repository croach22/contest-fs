import type { Asset } from "@/types/asset";

export const DEFAULT_IMAGE_DURATION_SEC = 5;

export const MEDIA_UPLOAD_CONTENT_TYPES = [
  "video/mp4",
  "video/x-msvideo",
  "video/quicktime",
  "video/mpeg",
  "video/webm",
  "video/ogg",
  "video/x-matroska",
  "video/mov",
  "video/heic",
  "video/hevc",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/heic",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/mp4",
  "audio/aac",
  "audio/ogg",
  "audio/webm",
  "audio/flac",
] as const;

export const MEDIA_UPLOAD_DROPBOX_EXTENSIONS = [
  ".mp4",
  ".mov",
  ".avi",
  ".mkv",
  ".webm",
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".heic",
  ".mp3",
  ".wav",
  ".aac",
  ".m4a",
  ".ogg",
  ".flac",
] as const;

export type AssetMediaKind = "video" | "image" | "audio" | "unknown";
export type AssetImageDimensions = {
  width: number;
  height: number;
};

export const isVideoMimeType = (fileType: string | null | undefined) => {
  const normalized = (fileType ?? "").toLowerCase().trim();
  return normalized.startsWith("video/") || normalized === "video";
};

export const isImageMimeType = (fileType: string | null | undefined) => {
  const normalized = (fileType ?? "").toLowerCase().trim();
  return normalized.startsWith("image/") || normalized === "image";
};

export const isAudioMimeType = (fileType: string | null | undefined) => {
  const normalized = (fileType ?? "").toLowerCase().trim();
  return normalized.startsWith("audio/") || normalized === "audio";
};

export const getAssetMediaKind = (
  fileType: string | null | undefined,
  variants?: Asset["variants"] | null,
): AssetMediaKind => {
  if (isImageMimeType(fileType)) {
    return "image";
  }
  if (isAudioMimeType(fileType)) {
    return "audio";
  }
  if (isVideoMimeType(fileType) || fileType === "video") {
    return "video";
  }

  const safeVariants = variants ?? {};
  const possibleMediaUrls = [
    safeVariants.image?.image_url,
    safeVariants.image?.thumbnail_url,
    safeVariants.audio?.audio_url,
    safeVariants.p1080?.video_url,
    safeVariants.p720?.video_url,
    safeVariants.p480?.video_url,
    safeVariants.p360?.video_url,
    safeVariants.p240?.video_url,
    safeVariants.full?.video_url,
    safeVariants.hls?.p720?.video_url,
  ].filter((url): url is string => typeof url === "string" && url.length > 0);

  const looksLikeImageByUrl = possibleMediaUrls.some((url) =>
    /\.(avif|bmp|gif|heic|heif|jpe?g|png|tiff?|webp)(?:[?#].*)?$/i.test(url),
  );
  if (looksLikeImageByUrl) {
    return "image";
  }

  const looksLikeAudioByUrl = possibleMediaUrls.some((url) =>
    /\.(aac|flac|m4a|mp3|ogg|wav|webm)(?:[?#].*)?$/i.test(url),
  );
  if (looksLikeAudioByUrl) {
    return "audio";
  }

  if (safeVariants.image?.image_url || safeVariants.image?.thumbnail_url) {
    return "image";
  }
  if (safeVariants.audio?.audio_url) {
    return "audio";
  }
  if (
    safeVariants.hls?.master?.video_url ||
    safeVariants.p720?.video_url ||
    safeVariants.p1080?.video_url ||
    safeVariants.full?.video_url
  ) {
    return "video";
  }
  if (safeVariants.waveform_index) {
    return "audio";
  }
  return "unknown";
};

export const getPreferredImageDimensions = (
  variants?: Asset["variants"] | null,
): AssetImageDimensions | null => {
  const safeVariants = variants ?? {};
  const width = Number(safeVariants.image?.width);
  const height = Number(safeVariants.image?.height);

  if (!Number.isFinite(width) || !Number.isFinite(height)) {
    return null;
  }

  if (width <= 0 || height <= 0) {
    return null;
  }

  return { width, height };
};

export const getPreferredThumbnailUrl = (
  variants?: Asset["variants"] | null,
): string | null => {
  const safeVariants = variants ?? {};
  return (
    safeVariants.image?.thumbnail_url ??
    safeVariants.p1080?.thumbnail_url ??
    safeVariants.p720?.thumbnail_url ??
    safeVariants.p480?.thumbnail_url ??
    safeVariants.p360?.thumbnail_url ??
    safeVariants.p240?.thumbnail_url ??
    null
  );
};

export const getPreferredMediaUrl = (
  variants?: Asset["variants"] | null,
  mediaKind: AssetMediaKind = "video",
): string | null => {
  const safeVariants = variants ?? {};
  if (mediaKind === "image") {
    return (
      safeVariants.image?.image_url ?? getPreferredThumbnailUrl(safeVariants)
    );
  }
  if (mediaKind === "audio") {
    return (
      safeVariants.audio?.audio_url ??
      safeVariants.full?.video_url ??
      safeVariants.p1080?.video_url ??
      null
    );
  }
  return (
    safeVariants.p720?.video_url ??
    safeVariants.p480?.video_url ??
    safeVariants.p360?.video_url ??
    safeVariants.full?.video_url ??
    safeVariants.p1080?.video_url ??
    safeVariants.p240?.video_url ??
    safeVariants.hls?.p720?.video_url ??
    null
  );
};

export const getAssetDurationSeconds = (
  asset?: Pick<Asset, "variants" | "video_duration_ms" | "file_type"> | null,
): number => {
  if (!asset) return 0;
  const mediaKind = getAssetMediaKind(asset.file_type, asset.variants);
  if (mediaKind === "image") {
    return DEFAULT_IMAGE_DURATION_SEC;
  }

  const durationInMs =
    asset.variants?.audio?.duration_in_ms ??
    asset.variants?.p1080?.duration_in_ms ??
    asset.variants?.p720?.duration_in_ms ??
    asset.variants?.p480?.duration_in_ms ??
    asset.variants?.p360?.duration_in_ms ??
    asset.variants?.p240?.duration_in_ms ??
    asset.video_duration_ms;

  if (durationInMs != null) {
    const parsed = Number(durationInMs);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed / 1000;
    }
  }

  if (asset.variants?.waveform_index?.durationSec) {
    const parsed = Number(asset.variants.waveform_index.durationSec);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }

  return 0;
};
