import { useCallback } from "react";
import useAuthToken from "./useAuthToken";
import handleProtectedApiCall from "../app/api/config/handleProtectedApiCall";
import { APIMethods } from "@/interfaces/common-interfaces";

export type makeProtectedApiCallType = (
  apiPath: string,
  method: APIMethods,
  requestBody: Record<string, unknown>,
  successCallback: <T>(callbackPayload: T) => void,
  failureCallback: (errorMessage?: string) => void,
  responseType?: "blob"
) => Promise<void>;

const useProtectedApiCall = () => {
  const accessToken = useAuthToken();
 
  const makeProtectedApiCall: makeProtectedApiCallType = useCallback(
    async (
      apiPath,
      method,
      requestBody,
      successCallback,
      failureCallback,
      responseType
    ) => {
      await handleProtectedApiCall(
        apiPath,
        method,
        requestBody,
        accessToken,
        successCallback,
        failureCallback,
        responseType
      );
    },
    [accessToken]
  );

  return { makeProtectedApiCall };
};

export default useProtectedApiCall;
