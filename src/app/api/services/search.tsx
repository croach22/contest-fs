import handleProtectedApiCall from "../config/handleProtectedApiCall";
import { API_PATHS } from "../config/endpoints";
import { encodeParameters } from "../config/utils";

export const getMixpeekSearchResults = async (
  query: string,
  queryType: string,
  organizationId: string,
  pageSize: number,
  searchparamsCV: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  successCallback: (callbackPayload: any) => void,
  failureCallback: () => void,
  fileId?: number,
  page?: number,
  filter?: string,
  groupByAsset: boolean = false,
) => {
  const url = encodeParameters(
    `${API_PATHS.SEARCH}/mixpeek/${searchparamsCV}`,
    {
      q: query,
      queryType: queryType,
      organizationId: organizationId,
      pageSize: String(pageSize),
      page: String(page ?? 1),
      filter: filter ?? "",
      ...(fileId ? { fileId: String(fileId) } : {}),
      groupByAsset: String(groupByAsset),
    },
  );

  await handleProtectedApiCall(
    url,
    "GET",
    {},
    successCallback,
    failureCallback,
  );
};
