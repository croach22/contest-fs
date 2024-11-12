// import { cookies } from "next/headers";

import { APIMethods } from "@/interfaces/common-interfaces";

const FetchProtectedApiCall = async (
    apiPath: string,
    method: APIMethods,
    requestBody: Record<string, unknown>,
    accessToken: string | null
  ) => {
    const headers: HeadersInit = new Headers();
    // const cookieStore = await cookies()
    // const theme = cookieStore.get('__session')
    // console.log("🚀 api theme", theme)
    headers.append("Content-Type", "application/json");
    if (accessToken) {
      headers.append("Authorization", accessToken);
    }
    const request: RequestInit = {
      method: method,
      headers: headers,
    };
    
    if (['POST', 'PATCH', 'PUT'].includes(method)) {
      request.body = JSON.stringify(requestBody);
    }
    return fetch(apiPath, request);
  };
  
  export default FetchProtectedApiCall;
  