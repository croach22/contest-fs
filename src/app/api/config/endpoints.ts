export const BASE = "https://xwxa46jk58.execute-api.us-east-1.amazonaws.com";
export const BASE_V2 = "https://staging.api-v2.clikphotos.app";

export const ENDPOINTS = {
  SEARCH: "search",
  ALBUM: "albums",
  DOWNLOAD: "download",
  PHOTO: "photo",
  USER:"user"
};
export const API_PATHS = {
  SEARCH: `${BASE_V2}/${ENDPOINTS.SEARCH}`,
  ALBUM: `${BASE_V2}/${ENDPOINTS.ALBUM}`,
  DOWNLOAD: `${BASE_V2}/${ENDPOINTS.DOWNLOAD}`,
  PHOTO: `${BASE_V2}/${ENDPOINTS.PHOTO}`,
  USER:`${BASE_V2}/${ENDPOINTS.USER}`
};
