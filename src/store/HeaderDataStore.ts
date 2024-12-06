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

  setaudioVisualToggle = (toggleValue: string) => {
    this.audioVisualToggle = toggleValue;
  };
  setclipVideoToggle = (toggleValue: string) => {
    this.clipVideoToggle = toggleValue;
  };
  setsearchResults = (searchData: any) => {
    this.searchResults = searchData;
  };
  setloading = (loading: boolean) => {
    this.loading = loading;
  };
  setexternalId = (exId: string) => {
    this.externalId = exId;
  };
  setsearchInput = (searchData: string) => {
    this.searchInput = searchData;
  };

  setsortOrder = (sortData: string) => {
    this.sortOrder = sortData;
  };

  appendSearchResults(newResults: any[]) {
    this.searchResults = [...this.searchResults, ...newResults];
  }

  incrementPage() {
    this.currentPage += 1;
  }

  setLoading(loading: boolean) {
    this.isLoading = loading;
  }

  setHasMore(hasMore: boolean) {
    this.hasMore = hasMore;
  }
  resetSearch() {
    this.searchResults = [];
    this.currentPage = 1;
    this.hasMore = true;
  }

  get clipsFoundText() {
    const count = this.searchResults?.results?.length || 0;
    return `${count} clips Found`;
  }
}

export const headerDataStore = new HeaderDataStore();
export default HeaderDataStore;
