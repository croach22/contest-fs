import { makeProtectedApiCallType } from "@/hooks/useProtectedApiCall";
import { API_PATHS } from "../config/endpoints";
import { encodeParameters } from "../config/utils";

export interface DownloadResponse {
  downloadUrl: string;
}

export const getDownloadAll = async (
    makeProtectedApiCall:makeProtectedApiCallType,
  successCallback: () => void,
  failureCallback: () => void
) => {
  await makeProtectedApiCall(
    API_PATHS.DOWNLOAD,
    "GET",
    {},
    successCallback,
    failureCallback
  );
};

export const getVideoDownloadUrl = async (
    makeProtectedApiCall: makeProtectedApiCallType,
  videoId: number,
  startTime: number,
  endTime: number,
  resolution: number,
  successCallback: (callbackPayload: DownloadResponse) => void,
  failureCallback: () => void
) => {
  const url = encodeParameters(`${API_PATHS.DOWNLOAD}/video/${videoId}`, {
    start_time: String(startTime),
    end_time: String(endTime),
    resolution: String(resolution),
  });
  await makeProtectedApiCall(
    url,
    "GET",
    {},
    successCallback,
    failureCallback,
    "blob"
  );
};


// export const getAllOrganizationContent = async (
//     makeProtectedApiCall: makeProtectedApiCallType,
//     organizationId: string | undefined,
//     page: number,
//     pageSize: number,
//     filter: string,
//     successCallback: <SearchContentType>(
//       callbackPayload: SearchContentType
//     ) => void,
//     failureCallback: (errorMessage?: string) => void
//   ) => { 
//     const url = encodeParameters(`${API_PATHS.SEARCH}/all`, {
//       organizationId: String(organizationId),
//       page: String(page),
//       pageSize: String(pageSize),
//       filter: String(filter),
//     });
  
//     await makeProtectedApiCall(url, "GET", {}, successCallback, failureCallback);
//   };