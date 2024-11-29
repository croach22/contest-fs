/* eslint-disable @typescript-eslint/no-explicit-any */
import { makeAutoObservable } from "mobx";

export interface ClipDetails {
  clip_id: number;
  title: string;
  created_time: string;
  duration: number;
  description: string;
  thumbnail_url: string;
}

class ClipSearchResultsStore {
  clips: any = [];
  loading = false;
  totalPages = 1;
  totalClipsLength = 0;
  page = 1;
  hasMore = true;

  constructor() {
    makeAutoObservable(this);
  }

  setClips(newClips: ClipDetails[]) {
    this.clips = newClips;
  }

  appendClips(newClips: ClipDetails[]) {
    this.clips = [...this.clips, ...newClips];
  }

  getClipDetails(clipId: number): ClipDetails | undefined {
    return this.clips.find((clip: ClipDetails) => clip.clip_id === clipId);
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

  setTotalClipsLength(length: number) {
    this.totalClipsLength = length;
  }

  setHasMore(hasMoreContent: boolean) {
    this.hasMore = hasMoreContent;
  }

  clearContent() {
    this.clips = [];
  }
}

export default ClipSearchResultsStore;
