const fetchProtectedApiCall = async (
  apiPath: string,
  method: string,
  requestBody: Record<string, unknown>,
) => {
  const headers: HeadersInit = new Headers();
  const getAccessToken = await fetch("/api/get-token");
  const { token: accessToken } = await getAccessToken.json();

  headers.append("Content-Type", "application/json");
  if (accessToken) {
    headers.append("Authorization", accessToken);
  }
  const request: RequestInit = {
    method: method,
    headers: headers,
  };

  if (method === "POST" || method === "PUT" || method === "PATCH") {
    request.body = JSON.stringify(requestBody);
  }
  return fetch(apiPath, request);
};

export default fetchProtectedApiCall;
