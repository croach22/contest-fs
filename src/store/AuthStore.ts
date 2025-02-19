/* eslint-disable @typescript-eslint/no-explicit-any */
/* AuthStore.ts */
import { makeAutoObservable, runInAction } from "mobx";
import apiService from "@/services/api.service";
import { getLastActiveOrganizationDetails } from "@/lib/utils";

export class AuthStore {
  loaded = false;
  organizationDetails: any = null;

  private beforeExpirationRef: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  /**
   * Called whenever the Clerk session changes (similar to your useEffect on session).
   * If session is present, derive the org details. Otherwise, reset.
   */
  setSession(session: any) {
    runInAction(() => {
      if (session) {
        const { organizationMemberships, lastActiveOrganizationId } =
          session?.user ?? {};
        this.organizationDetails = getLastActiveOrganizationDetails(
          organizationMemberships,
          session?.lastActiveOrganizationId ?? lastActiveOrganizationId,
        );
        this.loaded = true;
      } else {
        this.organizationDetails = null;
        this.loaded = false;
      }
    });
  }

  /**
   * Called whenever the user signs in or out (similar to your useEffect on isSignedIn).
   * If signed in, get a fresh token and schedule a refresh. If signed out, clear everything.
   */
  async handleSignInStatus(
    isSignedIn: boolean,
    getToken: () => Promise<string | null>,
  ) {
    if (isSignedIn) {
      await this.setTokenAndScheduleRefresh(getToken);
    } else {
      // Clear any token, org details, timeouts, etc.
      this.clearRefreshTimeout();
      apiService.setAuthToken("");
      runInAction(() => {
        this.organizationDetails = null;
        this.loaded = false;
      });
    }
  }

  /**
   * Helper method to set the token in your apiService and
   * schedule a refresh before the token expires.
   */
  private async setTokenAndScheduleRefresh(
    getToken: () => Promise<string | null>,
  ) {
    const newToken = await getToken();
    if (!newToken) return;

    apiService.setAuthToken(newToken);

    // Decode the JWT to figure out next refresh time
    const decodedToken = JSON.parse(atob(newToken.split(".")[1])); // naive decode
    const now = Date.now();
    const expireMs = decodedToken.exp * 1000 - now;
    const nbfMs = decodedToken.nbf * 1000 - now;
    const refreshTime = expireMs - nbfMs;

    console.log("Scheduling token refresh in:", refreshTime);

    this.clearRefreshTimeout(); // clear any old timeouts
    this.beforeExpirationRef = setTimeout(() => {
      this.setTokenAndScheduleRefresh(getToken);
    }, refreshTime);
  }

  /**
   * Clear any queued refresh.
   */
  private clearRefreshTimeout() {
    if (this.beforeExpirationRef) {
      clearTimeout(this.beforeExpirationRef);
      this.beforeExpirationRef = null;
    }
  }
}

// You can export a singleton instance
const authStore = new AuthStore();
export default authStore;
