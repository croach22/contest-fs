import handleProtectedApiCall from "../config/handleProtectedApiCall";
import { API_PATHS } from "../config/endpoints";
import { encodeParameters } from "../config/utils";

export interface SearchPhrase {
  text: string;
  start_time: number;
  end_time: number;
}

export interface SearchResult {
  file_id: string;
  phrases: SearchPhrase[];
  transcript?: string;
}

export interface SearchBody {
  responseData: SearchResult[];
}

export const getSearchKeyword = async (
  organizationId: string | undefined,
  keywords: string,
  filter: string,
  page: number,
  pageSize: number,
  successCallback: <SearchContentType>(
    callbackPayload: SearchContentType,
  ) => void,
  failureCallback: () => void,
  fileId?: number,
) => {
  const url = encodeParameters(API_PATHS.SEARCH, {
    keywords: keywords,
    organizationId: String(organizationId),
    filter: String(filter),
    page: String(page),
    pageSize: String(pageSize),
    ...(fileId && { fileId: String(fileId) }),
  });
  await handleProtectedApiCall(
    url,
    "GET",
    {},
    successCallback,
    failureCallback,
  );
};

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
