/* eslint-disable @typescript-eslint/no-explicit-any */
import { getVideoDetails } from "@/app/api/services/photo";
import { makeAutoObservable } from "mobx";

class VideoDetailsStore {
    selectedVideoData: any = {};
    loading = false;
    error: string | null = null;
    videoDetails: any = {};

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
                (res) => {
                    this.videoDetails = res.data; 
                },
                (err: string) => {
                    this.error = "Error fetching video details";
                    console.error("Error fetching video details:", err);
                },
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
