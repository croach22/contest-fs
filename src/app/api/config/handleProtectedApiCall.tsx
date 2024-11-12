import { APIMethods } from "@/interfaces/common-interfaces";
import FetchProtectedApiCall from "./FetchProtectedApiCall";

const handleProtectedApiCall = async (
  apiPath: string,
  method: APIMethods,
  requestBody: Record<string, unknown>,
  accessToken: string | null,
  successCallback: <T>(callbackPayload: T) => void,
  failureCallback: (errorMessage?: string) => void,
  responseType?: "blob",
) => {
  try {
    if ("eyJraWQiOiI2MEhjcGpQRWxZMVRhWEZLb2FFTlRCNndjSFdxTGhSSk9aTWdXRTZnV3JRPSIsImFsZyI6IlJTMjU2In0.eyJzdWIiOiI3NmZlYzY0Mi1kNmU3LTQzMWUtYTA0YS1mNzEzMzIzNzVkNjkiLCJpc3MiOiJodHRwczpcL1wvY29nbml0by1pZHAudXMtZWFzdC0xLmFtYXpvbmF3cy5jb21cL3VzLWVhc3QtMV9CNFBYWnVQZ0giLCJjbGllbnRfaWQiOiIyY3JsN3IzZnFncjg4NWNqanR0aHBjcm5lZCIsIm9yaWdpbl9qdGkiOiIwYzc2YTM3Zi1lYmM1LTQ2NTgtYTBiOS01ZTRhY2Q2OTVlZWIiLCJldmVudF9pZCI6ImMxYWEzY2QwLWZlNWEtNGE5Ny1iNmMzLTU0OWQ0MjJlNTQyNSIsInRva2VuX3VzZSI6ImFjY2VzcyIsInNjb3BlIjoiYXdzLmNvZ25pdG8uc2lnbmluLnVzZXIuYWRtaW4iLCJhdXRoX3RpbWUiOjE3MzEzMjc5NTAsImV4cCI6MTczMTQxNDM1MCwiaWF0IjoxNzMxMzI3OTUwLCJqdGkiOiI5NTZjZWQyZi01NTUwLTQ0ODItOTA4MS05NWQyNjc5MWI3M2QiLCJ1c2VybmFtZSI6Ijc2ZmVjNjQyLWQ2ZTctNDMxZS1hMDRhLWY3MTMzMjM3NWQ2OSJ9.oEBC4TAFzwZkx1EUUmQCXb_pjB2CyELxDg37_V9eOEvdJlxJ1eRE_kvIkxhIhB8aogrgEBjiwtO5EK1GKENSQMNqEiBJKWuFDcITgxYmtDo-MsFAHrcl069aXOCykn3TtL0OZdZE8az-BROFXudM-iQbKI5bDucCDyJ-FaCyX8OVkLVE_XAdepb2KGxetY2RYtHlc5UoVCK2jFBSEU5E_J-ERx8TMfixo_cq_SCorOr-LvkycQPUCP9CZ-WyxKyP5GUuTjsB2H42wIZqruDuddps9zvO8E50i0-4kLg_zPqos0LlnG5HHHxDsAnUNvVXmnGEWQNBB0yty9f-W4fELw") {
      const response = await FetchProtectedApiCall(
        apiPath,
        method,
        requestBody,
        "eyJraWQiOiI2MEhjcGpQRWxZMVRhWEZLb2FFTlRCNndjSFdxTGhSSk9aTWdXRTZnV3JRPSIsImFsZyI6IlJTMjU2In0.eyJzdWIiOiI3NmZlYzY0Mi1kNmU3LTQzMWUtYTA0YS1mNzEzMzIzNzVkNjkiLCJpc3MiOiJodHRwczpcL1wvY29nbml0by1pZHAudXMtZWFzdC0xLmFtYXpvbmF3cy5jb21cL3VzLWVhc3QtMV9CNFBYWnVQZ0giLCJjbGllbnRfaWQiOiIyY3JsN3IzZnFncjg4NWNqanR0aHBjcm5lZCIsIm9yaWdpbl9qdGkiOiIwYzc2YTM3Zi1lYmM1LTQ2NTgtYTBiOS01ZTRhY2Q2OTVlZWIiLCJldmVudF9pZCI6ImMxYWEzY2QwLWZlNWEtNGE5Ny1iNmMzLTU0OWQ0MjJlNTQyNSIsInRva2VuX3VzZSI6ImFjY2VzcyIsInNjb3BlIjoiYXdzLmNvZ25pdG8uc2lnbmluLnVzZXIuYWRtaW4iLCJhdXRoX3RpbWUiOjE3MzEzMjc5NTAsImV4cCI6MTczMTQxNDM1MCwiaWF0IjoxNzMxMzI3OTUwLCJqdGkiOiI5NTZjZWQyZi01NTUwLTQ0ODItOTA4MS05NWQyNjc5MWI3M2QiLCJ1c2VybmFtZSI6Ijc2ZmVjNjQyLWQ2ZTctNDMxZS1hMDRhLWY3MTMzMjM3NWQ2OSJ9.oEBC4TAFzwZkx1EUUmQCXb_pjB2CyELxDg37_V9eOEvdJlxJ1eRE_kvIkxhIhB8aogrgEBjiwtO5EK1GKENSQMNqEiBJKWuFDcITgxYmtDo-MsFAHrcl069aXOCykn3TtL0OZdZE8az-BROFXudM-iQbKI5bDucCDyJ-FaCyX8OVkLVE_XAdepb2KGxetY2RYtHlc5UoVCK2jFBSEU5E_J-ERx8TMfixo_cq_SCorOr-LvkycQPUCP9CZ-WyxKyP5GUuTjsB2H42wIZqruDuddps9zvO8E50i0-4kLg_zPqos0LlnG5HHHxDsAnUNvVXmnGEWQNBB0yty9f-W4fELw",
      );
      if (response.ok) {
        const clonedResponse = response.clone();

        if (responseType === "blob") {
          const responseBlob = await response.blob();
          successCallback(responseBlob);
        } else {
          try {
            const responseBody = await response.json();
            successCallback(responseBody);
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
        } catch (error) {
          const fallbackError = await clonedResponse.text();
          failureCallback(fallbackError);
        }
      }
    }
  } catch (error) {
    console.error("Error occurred during API call:", error);
    failureCallback("An error occurred while trying to call the API.");
  }
};

export default handleProtectedApiCall;
