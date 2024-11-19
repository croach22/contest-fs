import { API_PATHS } from '@/app/api/config/endpoints';
import handleProtectedApiCall from '@/app/api/config/handleProtectedApiCall';
import { v4 as uuid } from 'uuid'
const INGEST_BUCKET = 'clik-media-content-staging'
import { albumsFolderStore } from "@/store/AlbumsFolderStore";

export const getPresignedURL = async <T extends { url: string }>(
  file: File,
  sub: string,
  successCallback: (callbackPayload: T) => Promise<void>
) => {
  const payload = {
    key: buildKey(file),
    bucket: INGEST_BUCKET,
    eventId: "",
    sub: sub,
    filename: file.name,
    metadata: buildMetadata(file, sub)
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

export const uploadFiletoS3 = async (url: string, file: File, token: string, successCallback: <T>(callbackPayload: T) => void, failureCallback: <T>(callbackPayload: T) => void) => {

  await fetch(url, {
    body: file,
    method: 'PUT'
  }).then((response) => successCallback(response)).catch((error) => failureCallback(error))
}

const buildKey = (file: File) => {
  const organizationId = "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d" //TODO- Need to made this dynamic
  return `content-uploads/${organizationId}/${uuid()}_${file.name
    }`;
};

const buildMetadata = (file: File, sub: string) => {
  return {
    displayable: "true",
    filename: file.name,
    sub: sub, // TODO - Need to make this dynamic
    organization_id: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d", // TODO- Need to make this dynmaic,
    album_id: albumsFolderStore.selectedAlbumId,  // TODO - Need to make this dynamic
  };
};
