import { makeAutoObservable } from "mobx";

class HeaderDataStore {
  audioVisualToggle: string = "Visual";

  constructor() {
    makeAutoObservable(this);
  }

  setaudioVisualToggle = (toggleValue: string) => {
    this.audioVisualToggle = toggleValue;
  };
}

export const headerDataStore = new HeaderDataStore();
export default HeaderDataStore;
