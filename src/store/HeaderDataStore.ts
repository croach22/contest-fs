/* eslint-disable @typescript-eslint/no-explicit-any */
import { makeAutoObservable } from "mobx";

class HeaderDataStore {
  audioVisualToggle: string = "visual";
  clipVideoToggle: string = "video";
  searchResults: any = [];
  loading: boolean = false;
  searchInput: string = "";
  sortOrder: string = "";
  currentPage = 1;
  isLoading = false;
  hasMore = true;

  constructor() {
    makeAutoObservable(this);
  }

  setAudioVisualToggle = (toggleValue: string) => {
    this.audioVisualToggle = toggleValue;
  };
  setClipVideoToggle = (toggleValue: string) => {
    this.clipVideoToggle = toggleValue;
  };
  setSearchResults = (searchData: any) => {
    this.searchResults = searchData;
  };
  setLoading = (loading: boolean) => {
    this.loading = loading;
  };
  setSearchInput = (searchData: string) => {
    this.searchInput = searchData;
  };

  setsortOrder = (sortData: string) => {
    this.sortOrder = sortData;
  };

  get clipsFoundText() {
    const count = this.searchResults?.results?.length || 0;
    return `${count} ${this.clipVideoToggle === "clip" ? "clip" : "video"}${count > 1 ? "s" : ""} found`;
  }
}

export const headerDataStore = new HeaderDataStore();
export default HeaderDataStore;
