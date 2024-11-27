import { API_PATHS } from "../config/endpoints";
import handleProtectedApiCall from "../config/handleProtectedApiCall";

export const movePhotoData = async (
  organizationId: string | undefined,
  albumId: number,
  photoId: number[],
  successCallback: () => void,
  failureCallback: () => void,
) => {
  const moveAlbumData = {
    organization_id: organizationId,
    album_id: albumId,
    photo_ids: photoId,
  };
  const url = `${API_PATHS.PHOTO}`;
  await handleProtectedApiCall(
    url,
    "PATCH",
    moveAlbumData,
    successCallback,
    failureCallback,
  );
};

export const getVideoDetails = async (
  videoId: number,
  successCallback: () => void,
  failureCallback: () => void,
) => {
  const url = `${API_PATHS.PHOTO}/${videoId}`;
  await handleProtectedApiCall(
    url,
    "GET",
    {},
    successCallback,
    failureCallback,
  );
}