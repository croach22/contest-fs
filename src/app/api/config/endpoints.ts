import { configStore } from "@/store/ConfigStore";
const BASE_V2 = configStore.apiV2Server;

export const ENDPOINTS = {
  ALBUM: "albums",
  BRIEF: "briefs",
  CANCEL_UPLOAD: "presignedurl/cancel-upload",
  COMPLETE_UPLOAD: "presignedurl/complete-upload",
  CONVERSATION: "conversations",
  PHOTO: "photo",
  PRESIGNED: "presignedurl/video",
  PROJECT: "projects",
  SEARCH: "search",
  USER: "user",
};
export const API_PATHS = {
  ALBUM: `${BASE_V2}/${ENDPOINTS.ALBUM}`,
  BRIEF: `${BASE_V2}/${ENDPOINTS.BRIEF}`,
  CANCEL_UPLOAD: `${BASE_V2}/${ENDPOINTS.CANCEL_UPLOAD}`,
  COMPLETE_UPLOAD: `${BASE_V2}/${ENDPOINTS.COMPLETE_UPLOAD}`,
  PHOTO: `${BASE_V2}/${ENDPOINTS.PHOTO}`,
  PRESIGNED_URL: `${BASE_V2}/${ENDPOINTS.PRESIGNED}`,
  SEARCH: `${BASE_V2}/${ENDPOINTS.SEARCH}`,
  USER: `${BASE_V2}/${ENDPOINTS.USER}`,
};
