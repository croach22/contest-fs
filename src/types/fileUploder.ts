import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { Album } from "./album";
import { Multiparts } from "@/lib/s3Utils";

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

export interface fileDetails {
  id: string;
  file: File;
  progress: number;
  status: FILE_UPLOAD_STATUS;
  albumDetails: Album | null | undefined;
  xhr?: XMLHttpRequest;
  timeLeft: number;
  key?: string;
  uploadId?: string;
  errorMessage?: string;
  fileUploadFrom?: string;
}
export interface presignedUrlResponse {
  uploadId: string;
  urls: Multiparts;
  key: string;
}
