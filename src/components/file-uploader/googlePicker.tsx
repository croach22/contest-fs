export class GoogleDrivePicker {
  private developerKey: string;
  private clientId: string;
  private scope: string;
  private accessToken: string | null;
  private tokenClient: google.accounts.oauth2.TokenClient | null;

  constructor(
    developerKey: string,
    clientId: string,
    scope: string = "https://www.googleapis.com/auth/drive.file",
  ) {
    this.developerKey = developerKey;
    this.clientId = clientId;
    this.scope = scope;
    this.accessToken = null;
    this.tokenClient = null;
  }

  // Load Google APIs and Picker
  public async loadGoogleApis(): Promise<void> {
    return new Promise((resolve, reject) => {
      // Load the Google Identity Services script
      const gisScript = document.createElement("script");
      gisScript.src = "https://accounts.google.com/gsi/client";
      gisScript.async = true;
      gisScript.defer = true;

      // Load the Google APIs script
      const gapiScript = document.createElement("script");
      gapiScript.src = "https://apis.google.com/js/api.js";
      gapiScript.async = true;
      gapiScript.defer = true;

      gisScript.onload = () => {
        gapiScript.onload = () => {
          gapi.load("picker", () => {
            resolve();
          });
        };
        document.body.appendChild(gapiScript);
      };

      gisScript.onerror = reject;
      gapiScript.onerror = reject;

      document.body.appendChild(gisScript);
    });
  }

  // Authenticate and get access token
  public async authenticate(): Promise<string> {
    return new Promise((resolve, reject) => {
      this.tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: this.clientId,
        scope: this.scope,
        callback: (tokenResponse) => {
          if (tokenResponse.error) {
            reject(tokenResponse.error);
            return;
          }

          this.accessToken = tokenResponse.access_token;
          resolve(this.accessToken);
        },
      });

      this.tokenClient.requestAccessToken();
    });
  }

  public createPicker(
    onFilePicked: (
      files: google.picker.DocumentObject[],
      access_token: string,
    ) => void,
  ): void {
    if (!this.accessToken) {
      console.error(
        "Access token is not available. Please authenticate first.",
      );
      return;
    }

    // Extract app ID from client ID (numeric portion before .apps.googleusercontent.com)
    const appId = this.clientId.split("-")[0];
    const mediaView = new google.picker.DocsView(google.picker.ViewId.DOCS)
      .setSelectFolderEnabled(false)
      .setIncludeFolders(false)
      .setMimeTypes(["video/*", "image/*", "audio/*"].join(","));

    const picker = new google.picker.PickerBuilder()
      .setAppId(appId)
      .setOAuthToken(this.accessToken)
      .setDeveloperKey(this.developerKey)
      .addView(mediaView)
      .enableFeature(google.picker.Feature.MULTISELECT_ENABLED)
      .setCallback((data) => {
        if (
          data.action === google.picker.Action.PICKED &&
          data.docs &&
          this.accessToken
        ) {
          onFilePicked(data.docs, this.accessToken);
        } else if (data.action === google.picker.Action.CANCEL) {
          console.log("Picker closed without selecting files.");
        }
      })
      .build();

    picker.setVisible(true);
  }
}
