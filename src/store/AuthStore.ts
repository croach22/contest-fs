// stores/AuthStore.ts
import { makeAutoObservable } from "mobx";

class AuthStore {
  authToken: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  setAuthToken(token: string) {
    this.authToken = token;
  }

  clearAuthToken() {
    this.authToken = null;
  }

  get isAuthenticated(): boolean {
    return this.authToken !== null;
  }
}

export default AuthStore;
