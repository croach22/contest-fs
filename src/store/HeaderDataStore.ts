import { makeAutoObservable } from "mobx";

class HeaderDataStore {
  audioVisualToggle: string = "Visual";
  clipVideoToggle: string = "clip";

  constructor() {
    makeAutoObservable(this);
  }

  setaudioVisualToggle = (toggleValue: string) => {
    this.audioVisualToggle = toggleValue;
  };
  setclipVideoToggle = (toggleValue: string) => {
    this.clipVideoToggle = toggleValue;
  };
}

export const headerDataStore = new HeaderDataStore();
export default HeaderDataStore;
