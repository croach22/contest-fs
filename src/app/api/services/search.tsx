import { API_PATHS } from "../config/endpoints";
import { encodeParameters } from "../config/utils";
import { makeProtectedApiCallType } from "../../../hooks/useProtectedApiCall";

export const getAllOrganizationContent = async (
  makeProtectedApiCall: makeProtectedApiCallType,
  organizationId: string | undefined,
  page: number,
  pageSize: number,
  filter: string,
  successCallback: <SearchContentType>(
    callbackPayload: SearchContentType
  ) => void,
  failureCallback: (errorMessage?: string) => void
) => { 
  const url = encodeParameters(`${API_PATHS.SEARCH}/all`, {
    organizationId: String(organizationId),
    page: String(page),
    pageSize: String(pageSize),
    filter: String(filter),
  });

  await makeProtectedApiCall(url, "GET", {}, successCallback, failureCallback);
};