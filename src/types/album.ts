import { Asset } from "./asset";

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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  photos?: Asset[];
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

export interface MoveToAlbum {
  organization_id: string | undefined;
  destination_album_id?: number;
  photo_ids?: number[];
  album_ids?: number[];
}
