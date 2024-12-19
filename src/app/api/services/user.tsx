import { API_PATHS } from "../config/endpoints";
import handleProtectedApiCall from "../config/handleProtectedApiCall";

export const getUser = async (
  successCallback: <User>(callbackPayload: User) => void,
  failureCallback: () => void,
) => {
  await handleProtectedApiCall(
    API_PATHS.USER,
    "GET",
    {},
    successCallback,
    failureCallback,
  );
};
