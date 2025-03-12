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
    hls?: {
      full: VideoVariant;
      p720: VideoVariant;
    };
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
  transcription?: any;
}

interface VideoVariant {
  video_url: string;
}

interface VideoVariantWithDuration extends VideoVariant {
  s3_uri: string;
  thumbnail_url: string;
  duration_in_ms?: number | any;
}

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


export enum ASSET_UPLOAD_STATUS {
  PENDING = 'PENDING',
  META_DATA_SAVED = 'META_DATA_SAVED',
  COMPLETED= "COMPLETED",
  TRANSCODINGS_SAVED = 'TRANSCODINGS_SAVED'
}

export const ASSET_PROCESSING_STATUSES = ["META_DATA_SAVED", "TRANSCODINGS_SAVED"];


export enum AssetIngestStatus {
  METADATA_SAVED = 'META_DATA_SAVED',
  FILE_UPLOAD_STARTED = 'FILE_UPLOADING',
  FILE_UPLOAD_COMPLETED = 'FILE_UPLOADED',
  TRANSCODING_STARTED = 'TRANSCODING_STARTED',
  TRANSCODING_COMPLETED = 'TRANSCODING_COMPLETED',
}