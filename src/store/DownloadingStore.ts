import { makeAutoObservable } from "mobx";

class DownloadFileStore {
  progress = new Map<number, number>();
  isDownloading = new Map<number, boolean>();

  constructor() {
    makeAutoObservable(this);
  }

  setProgress(assetId: number, value: number) {
    this.progress.set(assetId, value);
  }

  getProgress(assetId: number) {
    return this.progress.get(assetId) ?? 0;
  }

  setIsDownloading(assetId: number, value: boolean) {
    this.isDownloading.set(assetId, value);
  }

  getIsDownloading(assetId: number) {
     return this.isDownloading.get(assetId) ?? false;
  }
  
  resetDownloadState(assetId: number) {
    this.progress.delete(assetId);
    this.isDownloading.delete(assetId);
  }
}

export const downloadVideoStore = new DownloadFileStore();
export default DownloadFileStore;