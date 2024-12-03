/* eslint-disable @typescript-eslint/no-explicit-any */
import { makeAutoObservable } from "mobx";

class HeaderDataStore {
  audioVisualToggle: string = "visual";
  clipVideoToggle: string = "clip";
  searchResults :any = [];
  loading : boolean = false;

  constructor() {
    makeAutoObservable(this);
  }

  setaudioVisualToggle = (toggleValue: string) => {
    this.audioVisualToggle = toggleValue;
  };
  setclipVideoToggle = (toggleValue: string) => {
    this.clipVideoToggle = toggleValue;
  };
  setsearchResults = (searchData :any) => {
    this.searchResults = searchData;
  }
  setloading=(loading : boolean)=>{
    this.loading = loading
  }
}

export const headerDataStore = new HeaderDataStore();
export default HeaderDataStore;
