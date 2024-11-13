import { API_PATHS } from "../config/endpoints";
import { makeProtectedApiCallType } from "../../../hooks/useProtectedApiCall";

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
    child_albums: Album[];
  }
  export interface moveAlbumDataType{
      organization_id:string | undefined;
      album_id:number,
      photo_id:number
  }
  
  export interface UpdateAlbum{
    id?:number;
    name?:string;
    event_id?:number | null;
    user_id?:number;
    organization_id?:string;
    parent_album_id?:number | null
    child_albums?:Album[]
  }

const getAlbum = async (
    makeProtectedApiCall: makeProtectedApiCallType ,
    orgId: string | undefined,
    successCallback: <AlbumsResponse>(callbackPayload: 
        AlbumsResponse) => void,
    failureCallback: () => void,
  ) => {
    const url = `${API_PATHS.ALBUM}?orgId=${orgId}`;
    await makeProtectedApiCall(url, "GET", {}, successCallback, failureCallback)

  };

  export default getAlbum;