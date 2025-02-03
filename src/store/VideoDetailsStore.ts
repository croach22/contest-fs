/* eslint-disable @typescript-eslint/no-explicit-any */
import { getVideoDetails } from "@/app/api/services/photo";
import { Asset } from '@/types/asset';
import { makeAutoObservable } from "mobx";

class VideoDetailsStore {
  selectedVideoData: Asset | undefined;
  loading = false;
  error: string | null = null;
  videoDetails: Asset | undefined;

  constructor() {
    makeAutoObservable(this);
  }

  setSelectedVideoData = (videoData: any) => {
    this.selectedVideoData = videoData;
  };

  fetchVideoDetails = async (videoId: number) => {
    if (!videoId) return;
    this.loading = true;
    this.error = null;
    try {
      await getVideoDetails(
        videoId,
        (res: any) => {
          this.videoDetails = res.data;
        },
        () => {},
      );
    } catch (error) {
      this.error = "An unexpected error occurred while fetching video details";
      console.error(
        "An unexpected error occurred while fetching video details:",
        error,
      );
    } finally {
      this.loading = false;
    }
  };
}

export const videoDetailsStore = new VideoDetailsStore();
export default VideoDetailsStore;
