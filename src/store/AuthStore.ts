import { makeAutoObservable } from "mobx";

class AuthCheckStore {
  isFromSignUp = false;  // Initialize as a boolean

  constructor() {
    makeAutoObservable(this);
  }

  // Action to update the isFromSignUp state
  setIsFromSignUp = (isSignup: boolean) => {
    this.isFromSignUp = isSignup;
  };
}
export default AuthCheckStore;