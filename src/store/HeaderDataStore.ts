/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  getMixpeekSearchResults,
  getSearchResults,
} from "@/app/api/services/search";
import { SortOrder } from "@/enums/sort-order";
import { Asset } from "@/types/asset";
import { makeAutoObservable } from "mobx";

class HeaderDataStore {
  audioVisualToggle: string = "visual";
  clipVideoToggle: string = "video";
  modelProvider: "twelve_labs" | "mixpeek" = "twelve_labs";
  searchResults: any = [];
  loading: boolean = false;
  searchInput: string = "";
  sortOrder: SortOrder | undefined = undefined;
  currentPage = 1;
  pageSize = 50;
  nextPageToken: string | undefined;

  constructor() {
    makeAutoObservable(this);
  }

  setAudioVisualToggle = (toggleValue: string) => {
    this.audioVisualToggle = toggleValue;
  };
  setClipVideoToggle = (toggleValue: string) => {
    this.clipVideoToggle = toggleValue;
  };
  setModelProvider = (modelProvider: "twelve_labs" | "mixpeek") => {
    this.modelProvider = modelProvider;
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
  setSortOrder = (sortData?: SortOrder) => {
    this.sortOrder = sortData;
  };
  setCurrentPage = (page: number) => {
    this.currentPage = page;
  };

  getQueryType = (): string =>
    this.audioVisualToggle === "Audio" ? "conversation" : "visual";

  fetchSearchResults = async (params: {
    organizationId: string;
    asset?: Asset;
    reset?: boolean;
  }) => {
    const { organizationId, asset, reset = true } = params;
    if (this.searchInput.trim() === "") return;
    if (reset) {
      this.nextPageToken = undefined;
    }

    const queryType = this.getQueryType();
    headerDataStore.setLoading(true);
    try {
      if (this.modelProvider === "twelve_labs") {
        await getSearchResults(
          this.searchInput,
          queryType,
          organizationId,
          this.pageSize,
          asset ? "clip" : this.clipVideoToggle,
          (res) => {
            headerDataStore.nextPageToken = res.pagination.nextPageToken;
            if (reset) {
              headerDataStore.setSearchResults(res);
            } else {
              const results = asset
                ? res.results
                : res.results.filter(
                    (result: any) =>
                      !headerDataStore.searchResults.results.some(
                        (r: any) => r.externalId === result.externalId,
                      ),
                  );

              headerDataStore.setSearchResults({
                pagination: res.pagination,
                results: [...headerDataStore.searchResults.results, ...results],
              });
            }
          },
          () => {},
          asset ? [asset.twelve_labs_id] : undefined,
          this.nextPageToken,
          this.sortOrder,
        );
      } else {
        await getMixpeekSearchResults(
          this.searchInput,
          queryType,
          organizationId,
          this.pageSize,
          asset ? "clip" : this.clipVideoToggle,
          (res) => {
            headerDataStore.nextPageToken = res.pagination.nextPageToken;
            if (reset) {
              headerDataStore.setSearchResults(res);
            } else {
              const results = asset
                ? res.results
                : res.results.filter(
                    (result: any) =>
                      !headerDataStore.searchResults.results.some(
                        (r: any) => r.fileId === result.fileId,
                      ),
                  );

              headerDataStore.setSearchResults({
                pagination: res.pagination,
                results: [...headerDataStore.searchResults.results, ...results],
              });
            }
          },
          () => {},
          asset ? [asset.id] : undefined,
          this.currentPage,
          this.sortOrder,
        );
      }
    } catch (err) {
      console.error("Error fetching search results:", err);
    } finally {
      headerDataStore.setLoading(false);
    }
  };

  loadMore = (params: { organizationId: string; asset?: Asset }) => {
    const { organizationId, asset } = params;
    this.currentPage += 1;
    this.fetchSearchResults({ organizationId, asset, reset: false });
  };

  get clipsFoundText() {
    const count = this.searchResults?.results?.length || 0;
    return `${count} ${this.clipVideoToggle === "clip" ? "clip" : "video"}${count > 1 ? "s" : ""} found`;
  }
}

export const headerDataStore = new HeaderDataStore();
export default HeaderDataStore;
