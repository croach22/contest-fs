import handleProtectedApiCall from "../config/handleProtectedApiCall";
import { API_PATHS } from "../config/endpoints";
import { encodeParameters } from "../config/utils";

export const getAllOrganizationContent = async (
  organizationId: string | undefined,
  page: number,
  pageSize: number,
  filter: string,
  successCallback: <SearchContentType>(
    callbackPayload: SearchContentType,
  ) => void,
  failureCallback: () => void,
) => {
  const url = encodeParameters(`${API_PATHS.SEARCH}/all`, {
    organizationId: String(organizationId),
    page: String(page),
    pageSize: String(pageSize),
    filter: String(filter),
  });
  await handleProtectedApiCall(
    url,
    "GET",
    {},
    successCallback,
    failureCallback,
  );
};

export const getSearchResults = async (
  query: string,
  queryType: string,
  organizationId: string,
  page: number,
  pageSize: number,
  searchparamsCV: string,
  filter: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  successCallback: (callbackPayload: any) => void,
  failureCallback: () => void,
) => {
  const url = encodeParameters(`${API_PATHS.SEARCH}/${searchparamsCV}`, {
    q: query,
    queryType: queryType,
    organizationId: organizationId,
    page: String(page),
    pageSize: String(pageSize),
    filter: filter,
  });

  await handleProtectedApiCall(
    url,
    "GET",
    {},
    successCallback,
    failureCallback,
  );
};
