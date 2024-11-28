/* eslint-disable @typescript-eslint/no-explicit-any */
import { makeAutoObservable } from "mobx";

class VideoDetailsStore {
    selectedVideoData: any = {};

  constructor() {
    makeAutoObservable(this);
  }

  setSelectedVideoData = (videoData:any) => {
    this.selectedVideoData = videoData;
  };
}

export const videoDetailsStore = new VideoDetailsStore();
export default VideoDetailsStore;