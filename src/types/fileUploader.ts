import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { Album } from "./album";
import { Multiparts } from "@/lib/s3Utils";
import Uploader from "@/lib/uploader";
import { Asset } from "./asset";

export interface FileData {
  id: string;
  name: string;
  bytes: number;
  isDir: boolean;
  link: string;
  linkType: string;
  icon: string;
  thumbnailLink: string;
}

type FileSource = "Dropbox" | "Google Drive" | "Local";
export interface FileDetailsParams {
  tempId: string;
  fileName: string;
  fileSizeBytes: number;
  fileType: string;
  fileSource: FileSource;
  isDir?: boolean;
  thumbnailUrl?: string;
  newUploader: Uploader;
  projectId?: number;
}

export interface FileMetadata {
  name: string;
  size: number;
  type: string;
  lastModified?: number;
}

export interface FileDetails {
  id: string;
  fileMetadata: FileMetadata;
  progress: number;
  status: FILE_UPLOAD_STATUS;
  albumDetails: Album | null | undefined;
  xhr?: XMLHttpRequest;
  timeLeft: number;
  errorMessage?: string;
  fileUploadFrom?: string;
  uploader: Uploader;
  asset: Asset;
  projectId?: number;
}

export interface PresignedUrlResponse {
  uploadId: string;
  urls: Multiparts;
  key: string;
}
