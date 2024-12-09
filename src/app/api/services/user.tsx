import { API_PATHS } from "../config/endpoints";
import handleProtectedApiCall from "../config/handleProtectedApiCall";

export interface CreateUserType {
  [key: string]: unknown;
  first_name: string | null | undefined;
  last_name: string | null | undefined;
  email: string | null | undefined;
  phone_number: string | null | undefined;
  external_id: string | null | undefined;
}

export const createUser = async (
  createUser: CreateUserType,
  successCallback: () => void,
  failureCallback: () => void,
) => {
  await handleProtectedApiCall(
    API_PATHS.USER,
    "POST",
    createUser,
    successCallback,
    failureCallback,
  );
};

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
