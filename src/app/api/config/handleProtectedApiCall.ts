import fetchProtectedApiCall from "./fetchProtectedApiCall";

const handleProtectedApiCall = async (
  apiPath: string,
  method: string,
  requestBody: Record<string, unknown>,
  successCallback: <T>(callbackPayload: T) => void,
  failureCallback: (errorMessage?: string) => void,
  responseType?: "blob",
) => {
  try {
    const response = await fetchProtectedApiCall(apiPath, method, requestBody);
    if (response.ok) {
      const clonedResponse = response.clone();

      if (responseType === "blob") {
        const responseBlob = await response.blob();
        successCallback(responseBlob);
      } else {
        try {
          const responseBody = await response.json();
          successCallback(responseBody);
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
        } catch (error) {
          const responseText = await clonedResponse.text();
          successCallback(responseText);
        }
      }
    } else {
      const clonedResponse = response.clone();
      try {
        const errorMessage = await response.text();
        failureCallback(errorMessage);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
      } catch (error) {
        const fallbackError = await clonedResponse.text();
        failureCallback(fallbackError);
      }
    }
  } catch (error) {
    console.error("Error occurred during API call:", error);
    failureCallback("An error occurred while trying to call the API.");
  }
};
export default handleProtectedApiCall;
