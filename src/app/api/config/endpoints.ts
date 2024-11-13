export const BASE = "https://xwxa46jk58.execute-api.us-east-1.amazonaws.com";
export const BASE_V2 = "https://staging.api-v2.clikphotos.app";

export const ENDPOINTS = {
    SEARCH: "search",
    PRESIGNED: "presignedurl"
  };
  export const API_PATHS = {
    SEARCH: `${BASE_V2}/${ENDPOINTS.SEARCH}`,
    PRESIGNED_URL: `${BASE_V2}/${ENDPOINTS.PRESIGNED}`
  };