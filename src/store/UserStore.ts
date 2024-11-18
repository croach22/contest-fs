import { LoginType } from "@/lib/utils";
import { makeAutoObservable } from "mobx";

class UserStore {
  isFrom:LoginType = LoginType.default;  // Initialize as a boolean

  constructor() {
    makeAutoObservable(this);
  }

  // Action to update the isFrom state
  setIsFrom = (isFrom: LoginType) => {
    this.isFrom = isFrom;
  };
}
export default UserStore;