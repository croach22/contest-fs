import { UpdatePhotoAlbum } from "@/types/asset";
import { API_PATHS } from "../config/endpoints";
import handleProtectedApiCall from "../config/handleProtectedApiCall";

export const getVideoDetails = async (
  videoId: number,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  successCallback: (response: any) => void,
  failureCallback: (errorMessage?: string) => void,
) => {
  const url = `${API_PATHS.PHOTO}/${videoId}`;
  await handleProtectedApiCall(
    url,
    "GET",
    {},
    successCallback,
    failureCallback,
  );
};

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
  fileId: number,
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
