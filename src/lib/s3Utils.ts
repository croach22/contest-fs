import { API_PATHS } from "@/app/api/config/endpoints";
import handleProtectedApiCall from "@/app/api/config/handleProtectedApiCall";
import { v4 as uuid } from "uuid";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { ENVIRONMENT, STAGING_INGEST_BUCKET, PRODUCTION_INGEST_BUCKET } from "@/app/api/config/config";
const INGEST_BUCKET = ENVIRONMENT == 'PRODUCTION' ? PRODUCTION_INGEST_BUCKET : STAGING_INGEST_BUCKET;
export const getPresignedURL = async <T extends { url: string }>(
  file: File,
  sub: string,
  organizationId: string,
  successCallback: (callbackPayload: T) => Promise<void>,
) => {
  const payload = {
    key: buildKey(file, organizationId),
    bucket: INGEST_BUCKET,
    filename: file.name,
    imageMetadata: buildMetadata(file, sub, organizationId),
    contentType: file.type,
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
    },
  );
};

const buildKey = (file: File, organizationId: string) => {
  return `content-uploads/${organizationId}/${uuid()}_${file.name}`;
};

const buildMetadata = (file: File, sub: string, organizationId: string) => {
  return {
    displayable: "true",
    filename: file.name,
    organization_id: organizationId,
    album_id:
      albumsFolderStore.selectedAlbumId || albumsFolderStore.albums[0].id,
  };
};
