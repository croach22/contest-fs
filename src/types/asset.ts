import { Transcript } from "./transcript";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Asset {
  id: number;
  album_id: number;
  created_time: string;
  user_id: number;
  filename: string;
  ingest_key: string;
  variants: {
    full?: VideoVariant;
    p240?: VideoVariantWithDuration;
    p360?: VideoVariantWithDuration;
    p480?: VideoVariantWithDuration;
    p720?: VideoVariantWithDuration;
    p1080?: VideoVariantWithDuration;
    image?: ImageVariant;
    audio?: AudioVariant;
    hls?: {
      master: VideoVariant;
      full: VideoVariant;
      p720: VideoVariant;
      trickplay: VideoVariant;
    };
    waveform_index?: WaveformIndex;
  };
  exif: any | null;
  capture_time: any | null;
  file_type: string;
  organization_id: string;
  video_duration_ms: number | null;
  display_name: string | null;
  file_size_bytes: number;
  twelve_labs_id: string;
  upload_status: string;
  transcription?: Transcript;
}

interface VideoVariant {
  video_url: string;
}

interface VideoVariantWithDuration extends VideoVariant {
  s3_uri: string;
  thumbnail_url: string;
  duration_in_ms?: number | any;
}

interface ImageVariant {
  image_url?: string;
  thumbnail_url?: string;
  s3_uri?: string;
  width?: number;
  height?: number;
}

interface AudioVariant {
  audio_url?: string;
  s3_uri?: string;
  duration_in_ms?: number | any;
}

// Legacy chunked format (v1)
export interface WaveformIndexV1 {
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
}

// New single-file format (v2)
export interface WaveformIndexV2 {
  version: 2;
  assetId: string;
  durationSec: number;
  numPeaks: number;
  peaksPerSec: number;
  format: string;
  audioSampleRate: number;
  waveformUrl: string;
}

export type WaveformIndex = WaveformIndexV1 | WaveformIndexV2;

export interface SelectedIds {
  selectedIds: number[];
}
export interface UpdatePhotoAlbum {
  album_id: number;
  organization_id: string;
  display_name: string;
}
export interface Words {
  start: number;
  end: number;
  value: string;
}
export interface highlightType {
  start: number;
}
