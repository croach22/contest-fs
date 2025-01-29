/* eslint-disable @typescript-eslint/no-explicit-any */
import { getSearchResults } from '@/app/api/services/search';
import { Asset } from '@/types/asset';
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
  pageSize = 2;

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
  setSortOrder = (sortData: string) => {
    this.sortOrder = sortData;
  };
  setCurrentPage = (page: number) => {
    this.currentPage = page;
  }

  getQueryType = (): string =>
    this.audioVisualToggle === "Audio" ? "conversation" : "visual";


  fetchSearchResults = async (params: { organizationId: string, asset?: Asset, reset?: boolean }) => {
    const { organizationId, asset, reset = true } = params;
    console.log(this.searchInput, asset?.twelve_labs_id);
    
    if (this.searchInput.trim() === "") return;

    const queryType = this.getQueryType();
    headerDataStore.setLoading(true);
    try {
      await getSearchResults(
        this.searchInput,
        queryType,
        organizationId,
        this.currentPage,
        this.pageSize,
        asset ? 'clip' : this.clipVideoToggle,
        this.sortOrder,
        (res) => {
          if (reset) {
            headerDataStore.setSearchResults(res);
          } else {
            headerDataStore.setSearchResults({
              pagination: res.pagination,
              results: [
                ...headerDataStore.searchResults.results,
                ...res.results.filter((result: any) => !headerDataStore.searchResults.results.find((r: any) => r.externalId === result.externalId)),
              ],
            });
          }
        },
        () => {},
        asset ? asset.twelve_labs_id : undefined,
      );
    } catch (err) {
      console.error("Error fetching search results:", err);
    } finally {
      headerDataStore.setLoading(false);
    }
  };

  loadMore = (params: { organizationId: string, asset?: Asset }) => {
    const { organizationId, asset } = params;
    this.currentPage += 1;
    this.fetchSearchResults({ organizationId, asset, reset: false });
  }

  get clipsFoundText() {
    const count = this.searchResults?.results?.length || 0;
    return `${count} ${this.clipVideoToggle === "clip" ? "clip" : "video"}${count > 1 ? "s" : ""} found`;
  }
}

export const headerDataStore = new HeaderDataStore();
export default HeaderDataStore;
