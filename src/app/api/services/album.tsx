import { API_PATHS } from "../config/endpoints";
import handleProtectedApiCall from "../config/handleProtectedApiCall";

export interface CreateAlbum {
  name: string;
  organization_id: string | undefined;
  user_id: number | undefined;
  parent_album_id?: number | null;
}

export interface Album {
  id: number;
  name: string;
  event_id: number | null;
  created_time: string;
  user_id: number;
  organization_id: string;
  parent_album_id: number | null;
  display_name: string;
  other_albums: Album[];
  child_albums?:Album[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  photos? :any
}
export interface moveAlbumDataType {
  organization_id: string | undefined;
  album_id: number;
  photo_id: number;
}

export interface UpdateAlbum {
  id?: number;
  name?: string;
  event_id?: number | null;
  user_id?: number;
  organization_id?: string;
  parent_album_id?: number | null;
  child_albums?: Album[];
}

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

export const moveAlbum = async (
  organizationId: string | undefined,
  albumId: number,
  photoId: number,
  successCallback: () => void,
  failureCallback: () => void,
) => {
  const moveAlbumData = {
    organization_id: organizationId,
    album_id: albumId,
    photo_id: photoId,
  };
  const url = `${API_PATHS.PHOTO}/${encodeURIComponent(photoId)}`;
  await handleProtectedApiCall(
    url,
    "PATCH",
    moveAlbumData,
    successCallback,
    failureCallback,
  );
};

export const getAlbumById = async (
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
