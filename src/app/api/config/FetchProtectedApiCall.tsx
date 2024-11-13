const FetchProtectedApiCall = async (
    apiPath: string,
    method: string,
    requestBody: Record<string, unknown>,
    accessToken: string | null
  ) => {
    const headers: HeadersInit = new Headers();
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
  
  export default FetchProtectedApiCall;
  