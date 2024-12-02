import { UpdatePhotoAlbum } from "@/types/videoItem";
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  successCallback: any,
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

export const deletePhotho = async (
  photoId: number,
  successCallback: () => void,
  failureCallback: () => void,
) => {
  const url = `${API_PATHS.PHOTO}/${photoId}`;
  await handleProtectedApiCall(
    url,
    "DELETE",
    {},
    successCallback,
    failureCallback,
  );
};

export const updatePhoto = async (
  updatedAlbum: UpdatePhotoAlbum,
  fileId:number,
  successCallback: () => void,
  failureCallback: () => void,
) => {
  const url = `${API_PATHS.PHOTO}/${fileId}`;
  await handleProtectedApiCall(
    url,
    "PATCH",
    updatedAlbum as unknown as Record<string, unknown>,
    successCallback,
    failureCallback,
  );
};