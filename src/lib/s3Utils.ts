import { API_PATHS } from '@/app/api/config/endpoints';
import handleProtectedApiCall from '@/app/api/config/handleProtectedApiCall';
import { v4 as uuid } from 'uuid'
const INGEST_BUCKET = 'clikalbum-media-ingest-staging'
import { albumsFolderStore } from "@/store/AlbumsFolderStore";

export const getPresignedURL = async <T extends { url: string }> (
  file: File,
  sub: string,
  organizationId: string,
  successCallback: (callbackPayload: T) => Promise<void>
) => {
  const payload = {
    key: buildKey(file, organizationId),
    bucket: INGEST_BUCKET,
    event_id: 1662, // Need to get Rid of this
    filename: file.name,
    imageMetadata: buildMetadata(file, sub, organizationId),
    contentType: file.type
  };

  await handleProtectedApiCall(
    `${API_PATHS.PRESIGNED_URL}`,
    'POST',
    payload,
    (response) => {
      return successCallback(response);
    },
    (errorMessage) => {
      console.log('errorMessage =?', errorMessage);
    }
  );
};

const buildKey = (file: File, organizationId: string) => {
  return `content-uploads/${organizationId}/${uuid()}_${file.name
    }`;
};

const buildMetadata = (file: File, sub: string, organizationId: string) => {
  return {
    displayable: "true",
    filename: file.name,
    organization_id: organizationId,
    album_id: albumsFolderStore.selectedAlbumId,
    event_id: 1662 // Need to get rid of this
  }
};
