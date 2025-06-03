/* eslint-disable @typescript-eslint/no-explicit-any */
import { getMixpeekSearchResults } from "@/app/api/services/search";
import { SortOrder } from "@/enums/sort-order";
import { Asset } from "@/types/asset";
import { makeAutoObservable } from "mobx";
import { SearchMode } from "@/types/search";

class HeaderDataStore {
  audioVisualToggle: string = "visual";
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

  getQueryType = (): SearchMode =>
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
      await getMixpeekSearchResults(
        this.searchInput,
        queryType,
        organizationId,
        this.pageSize,
        "clip",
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
    return `${count} clip${count === 1 ? "" : "s"} found`;
  }
}

export const headerDataStore = new HeaderDataStore();
export default HeaderDataStore;
