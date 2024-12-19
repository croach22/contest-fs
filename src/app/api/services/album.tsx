import { CreateAlbum, UpdateAlbum } from "@/types/album";
import { API_PATHS } from "../config/endpoints";
import handleProtectedApiCall from "../config/handleProtectedApiCall";

export const createAlbum = async (
  albumData: CreateAlbum,
  successCallback: () => void,
  failureCallback: () => void,
) => {
  await handleProtectedApiCall(
    API_PATHS.ALBUM,
    "POST",
    albumData as unknown as Record<string, unknown>,
    successCallback,
    failureCallback,
  );
};

const getAlbum = async (
  orgId: string | undefined,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  successCallback: any,
  failureCallback: () => void,
) => {
  const url = `${API_PATHS.ALBUM}?orgId=${orgId}`;
  await handleProtectedApiCall(
    url,
    "GET",
    {},
    successCallback,
    failureCallback,
  );
};

export const deleteAlbum = async (
  albumId: number,
  successCallback: () => void,
  failureCallback: () => void,
) => {
  const url = `${API_PATHS.ALBUM}/${albumId}`;
  await handleProtectedApiCall(
    url,
    "DELETE",
    {},
    successCallback,
    failureCallback,
  );
};

export const updateAlbum = async (
  updatedAlbum: UpdateAlbum,
  successCallback: () => void,
  failureCallback: () => void,
) => {
  const url = `${API_PATHS.ALBUM}/${updatedAlbum.id}`;
  await handleProtectedApiCall(
    url,
    "PUT",
    updatedAlbum as unknown as Record<string, unknown>,
    successCallback,
    failureCallback,
  );
};

export const moveAlbums = async (
  organizationId: string | undefined,
  albumId: number,
  albumIds: number[] | undefined,
  photoIds: number[],
  successCallback: () => void,
  failureCallback: () => void,
) => {
  const moveAlbumData = {
    organization_id: organizationId,
    destination_album_id: albumId,
    photo_ids: photoIds,
    album_ids: albumIds,
  };
  const url = `${API_PATHS.ALBUM}`;
  await handleProtectedApiCall(
    url,
    "PUT",
    moveAlbumData,
    successCallback,
    failureCallback,
  );
};

export const getSelectedFolderDetails = async (
  albumId: number | string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  successCallback: any,
  failureCallback: () => void,
) => {
  const url = `${API_PATHS.ALBUM}/${albumId}/details`;
  await handleProtectedApiCall(
    url,
    "GET",
    {},
    successCallback,
    failureCallback,
  );
};

export default getAlbum;
