import { Caption } from "@remotion/captions";

export type AssetUploadProgress = {
  progress: number;
  loadedBytes: number;
  totalBytes: number;
};

export type AssetState =
  | {
      type: "pending-upload";
    }
  | {
      type: "in-progress";
      progress: AssetUploadProgress;
    }
  | {
      type: "uploaded";
    }
  | {
      type: "error";
      error: Error;
      canRetry: boolean;
    };

export type AssetUploadTask = {
  type: "uploading";
  assetId: string;
  asset: EditorStarterAsset;
  status: AssetUploadProgress;
  startedAt: number;
  id: string;
};

type BaseAsset = {
  filename: string;
  id: string;
  size: number;
  remoteUrl: string | null;
  remoteFileKey: string | null;
  mimeType: string;
};

export type ImageAsset = BaseAsset & {
  type: "image";
  width: number;
  height: number;
};

// Legacy chunked format (v1)
export type WaveformIndexV1 = {
  version?: 1; // Optional for backward compatibility
  url: string;
  format: string;
  s3_uri: string;
  assetId: string;
  numChunks: number;
  durationSec: number;
  valuesPerChunk: number;
  audioSampleRate: number;
  chunkDurationSec: number;
  waveformSamplesPerSec: number;
};

// New single-file format (v2)
export type WaveformIndexV2 = {
  version: 2;
  assetId: string;
  durationSec: number;
  numPeaks: number;
  peaksPerSec: number;
  format: string;
  audioSampleRate: number;
  waveformUrl: string;
};

export type WaveformIndex = WaveformIndexV1 | WaveformIndexV2;

export type VideoAsset = BaseAsset & {
  type: "video";
  durationInSeconds: number;
  hasAudioTrack: boolean;
  width: number;
  height: number;
  trickplayUrl?: string | null;
  thumbnailUrl?: string | null;
  highResUrl?: string | null;
  waveformIndex?: WaveformIndex | null;
};

export type GifAsset = BaseAsset & {
  type: "gif";
  durationInSeconds: number;
  width: number;
  height: number;
};

export type AudioAsset = BaseAsset & {
  type: "audio";
  durationInSeconds: number;
  waveformIndex?: WaveformIndex | null;
};

export type CaptionAsset = BaseAsset & {
  type: "caption";
  captions: Caption[];
};

export type EditorStarterAsset =
  | ImageAsset
  | VideoAsset
  | GifAsset
  | AudioAsset
  | CaptionAsset;
