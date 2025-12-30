import { API_PATHS } from "@/app/api/config/endpoints";
import handleProtectedApiCall from "@/app/api/config/handleProtectedApiCall";
import { v4 as uuid } from "uuid";
import {
  ENVIRONMENT,
  STAGING_INGEST_BUCKET,
  PRODUCTION_INGEST_BUCKET,
} from "@/app/api/config/config";
import { PresignedUrlResponse } from "@/types/fileUploader";

export type Multiparts = { partNumber: number; url: string }[];

export const getPresignedURL = async <T extends PresignedUrlResponse>(
  file: File,
  organizationId: string,
  albumId: number,
  successCallback: (callbackPayload: T) => Promise<void>,
  projectId?: number,
  partSize: number = 50 * 1024 * 1024, // 50MB
) => {
  const payload = {
    key: buildKey(file, organizationId),
    bucket: getIngestBucketName(),
    filename: file.name,
    imageMetadata: buildMetadata(file, organizationId, albumId, projectId),
    contentType: file.type,
    fileSize: file.size,
    partSize: partSize,
  };

  await handleProtectedApiCall(
    `${API_PATHS.PRESIGNED_URL}`,
    "POST",
    payload,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (response: any) => {
      return successCallback(response);
    },
    (errorMessage) => {
      console.error("errorMessage =?", errorMessage);
      throw new Error(errorMessage);
    },
  );
};

const sanitizeNonAscii = (str: string) => {
  return str
    .replace(/[\u0000-\u001F\u007F]/g, "") // drop CTL + DEL
    .replace(/[^\x20-\x7E]/g, "") // drop non-ASCII
    .trim(); // no leading/trailing SP
};

const buildKey = (file: File, organizationId: string) => {
  return `content-uploads/${organizationId}/${uuid()}_${sanitizeNonAscii(file.name)}`;
};

const buildMetadata = (
  file: File,
  organizationId: string,
  albumId: number,
  projectId?: number,
) => {
  return {
    displayable: "true",
    filename: sanitizeNonAscii(file.name),
    organization_id: organizationId,
    album_id: albumId,
    project_id: projectId,
  };
};

export const getIngestBucketName = () => {
  const INGEST_BUCKET =
    ENVIRONMENT == "PRODUCTION"
      ? PRODUCTION_INGEST_BUCKET
      : STAGING_INGEST_BUCKET;
  return INGEST_BUCKET;
};

export const completeUpload = async (
  key: string,
  uploadId: string,
  parts: { PartNumber: number; ETag: string }[],
) => {
  await handleProtectedApiCall(
    `${API_PATHS.COMPLETE_UPLOAD}`,
    "POST",
    {
      key,
      uploadId,
      parts,
      bucket: getIngestBucketName(),
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (response: any) => {
      return response;
    },
    (errorMessage) => {
      console.error("errorMessage =?", errorMessage);
      throw new Error(errorMessage);
    },
  );
};

export const cancelUpload = async (key: string, uploadId: string) => {
  const payload = {
    key,
    bucket: getIngestBucketName(),
    uploadId,
  };
  await handleProtectedApiCall(
    `${API_PATHS.CANCEL_UPLOAD}`,
    "POST",
    payload,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (response: any) => {
      return response;
    },
    (errorMessage) => {
      console.error("errorMessage =?", errorMessage);
    },
  );
};
