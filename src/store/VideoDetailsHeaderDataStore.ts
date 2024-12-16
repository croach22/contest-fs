import { makeAutoObservable } from "mobx";

class VideoDetailsHeaderDataStore {
  externalId: string = "";
  videoDetailsSearchInputValue: string = "";

  constructor() {
    makeAutoObservable(this);
  }

  setExternalId = (exId: string) => {
    this.externalId = exId;
  };

  setVideoDetailsSearchInputValue = (searchValue: string) => {
    this.videoDetailsSearchInputValue = searchValue;
  };
}

export const videoDetailsHeaderDataStore = new VideoDetailsHeaderDataStore();
export default VideoDetailsHeaderDataStore;
