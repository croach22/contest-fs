/* eslint-disable @typescript-eslint/no-explicit-any */
import { makeAutoObservable } from "mobx";

export interface VideoDetails {
    file_id: number;
    filename: string;
    created_time: string;
    segments:any;
    transcript: string;
    variants: any;
  }

class OrganizationContentStore {
  organizationContent: VideoDetails[] = [];
  loading = false;
  totalPages = 1;
  totalContentLength = 0;
  sortOrder = "new";
  page = 1;
  hasMore = true;

  constructor() {
    makeAutoObservable(this);
  }

  setOrganizationContent(newContent: VideoDetails[]) {
    this.organizationContent = newContent;
  }

  appendOrganizationContent(newContent: VideoDetails[]) {
    this.organizationContent = [...this.organizationContent, ...newContent];
  }

  getVideoDetails(fileId: number): VideoDetails | undefined {
    return this.organizationContent?.find(
      (result: VideoDetails) => result.file_id === fileId
    );
  }

  setLoading(isLoading: boolean) {
    this.loading = isLoading;
  }

  setPage(newPage: number) {
    this.page = newPage;
  }

  setTotalPages(newTotalPages: number) {
    this.totalPages = newTotalPages;
  }

  setTotalContentLength(length: number) {
    this.totalContentLength = length;
  }

  setSortOrder(order: string) {
    this.sortOrder = order;
  }

  setHasMore(hasMoreContent: boolean) {
    this.hasMore = hasMoreContent;
  }

  clearContent() {
    this.organizationContent = [];
  }
}

export default OrganizationContentStore;
