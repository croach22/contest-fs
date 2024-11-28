import { API_PATHS } from "../config/endpoints";
import { encodeParameters } from "../config/utils";
import handleProtectedApiCall from "../config/handleProtectedApiCall";

export interface DownloadResponse {
  downloadUrl: string;
}

export const getDownloadAll = async (
  successCallback: () => void,
  failureCallback: () => void,
) => {
  await handleProtectedApiCall(
    API_PATHS.DOWNLOAD,
    "GET",
    {},
    successCallback,
    failureCallback,
  );
};

export const getVideoDownloadUrl = async (
  videoId: number,
  startTime: number,
  endTime: number,
  resolution: number,
  successCallback: (callbackPayload: DownloadResponse) => void,
  failureCallback: () => void,
) => {
  const url = encodeParameters(`${API_PATHS.DOWNLOAD}/video/${videoId}`, {
    start_time: String(startTime),
    end_time: String(endTime),
    resolution: String(resolution),
  });
  await handleProtectedApiCall(
    url,
    "GET",
    {},
    successCallback as unknown as (callbackPayload: unknown) => void,
    failureCallback,
    "blob",
  );
};
