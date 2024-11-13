import { API_PATHS } from "../config/endpoints";
import handleProtectedApiCall from "../config/handleProtectedApiCall";

export interface CreateUserType {
  first_name: string | null | undefined;
  last_name: string | null | undefined;
  email: any;
  phone_number: any;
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