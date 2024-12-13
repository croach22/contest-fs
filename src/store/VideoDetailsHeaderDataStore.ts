import { makeAutoObservable } from "mobx";

class VideoDetailsHeaderDataStore {
  externalId: string = "";
  videoDetailsSearchInputValue: string = "";
  clipStartTime: number = 0;

  constructor() {
    makeAutoObservable(this);
  }

  setExternalId = (exId: string) => {
    this.externalId = exId;
  };

  setClipStartTime = (startTime: number) => {
    this.clipStartTime = startTime;
  };

  setVideoDetailsSearchInputValue = (searchValue: string) => {
    this.videoDetailsSearchInputValue = searchValue;
  };
}

export const videoDetailsHeaderDataStore = new VideoDetailsHeaderDataStore();
export default VideoDetailsHeaderDataStore;
