import { configStore } from "@/store/ConfigStore";
const BASE_V2 = configStore.apiV2Server

export const ENDPOINTS = {
  SEARCH: "search",
  ALBUM: "albums",
  DOWNLOAD: "download",
  PHOTO: "photo",
  PROJECT: "projects",
  USER: "user",
  PRESIGNED: "presignedurl/video",
  COMPLETE_UPLOAD: "presignedurl/complete-upload",
  CANCEL_UPLOAD: "presignedurl/cancel-upload",
};
export const API_PATHS = {
  SEARCH: `${BASE_V2}/${ENDPOINTS.SEARCH}`,
  ALBUM: `${BASE_V2}/${ENDPOINTS.ALBUM}`,
  DOWNLOAD: `${BASE_V2}/${ENDPOINTS.DOWNLOAD}`,
  PHOTO: `${BASE_V2}/${ENDPOINTS.PHOTO}`,
  USER: `${BASE_V2}/${ENDPOINTS.USER}`,
  PRESIGNED_URL: `${BASE_V2}/${ENDPOINTS.PRESIGNED}`,
  COMPLETE_UPLOAD: `${BASE_V2}/${ENDPOINTS.COMPLETE_UPLOAD}`,
  CANCEL_UPLOAD: `${BASE_V2}/${ENDPOINTS.CANCEL_UPLOAD}`,
};
