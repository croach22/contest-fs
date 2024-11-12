export const BASE = "https://xwxa46jk58.execute-api.us-east-1.amazonaws.com";
export const BASE_V2 = process.env.VITE_API_V2_SERVER;

export const ENDPOINTS = {
    SEARCH: "search"
  };
  export const API_PATHS = {
    SEARCH: `${BASE_V2}/${ENDPOINTS.SEARCH}`
  };