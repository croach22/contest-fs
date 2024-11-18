import { makeAutoObservable } from "mobx";
import { NEXT_PUBLIC_API_V2_SERVER, ENVIRONMENT } from "../app/api/config/config";

class ConfigStore {
  environment: string;
  apiV2Server: string;

  constructor() {
    makeAutoObservable(this);
    this.environment = ENVIRONMENT;
    this.apiV2Server = NEXT_PUBLIC_API_V2_SERVER;
  }
}

export const configStore = new ConfigStore();
export default ConfigStore;
