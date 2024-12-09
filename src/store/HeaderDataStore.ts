/* eslint-disable @typescript-eslint/no-explicit-any */
import { makeAutoObservable } from "mobx";

class HeaderDataStore {
  audioVisualToggle: string = "visual";
  clipVideoToggle: string = "clip";
  searchResults: any = [];
  loading: boolean = false;
  searchInput: string = "";
  sortOrder: string = "";
  currentPage = 1;
  isLoading = false;
  hasMore = true;
  externalId: string = "";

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
  setExternalId = (exId: string) => {
    this.externalId = exId;
  };
  setSearchInput = (searchData: string) => {
    this.searchInput = searchData;
  };

  setsortOrder = (sortData: string) => {
    this.sortOrder = sortData;
  };

  get clipsFoundText() {
    const count = this.searchResults?.results?.length || 0;
    return `${count} clips Found`;
  }
}

export const headerDataStore = new HeaderDataStore();
export default HeaderDataStore;
