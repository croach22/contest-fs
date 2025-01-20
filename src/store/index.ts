import { enableStaticRendering } from "mobx-react-lite";
import AlbumsFolderStore from "./AlbumsFolderStore";
import UserStore from "./UserStore";
import ConfigStore from "./ConfigStore";
import VideoDetailsStore from "./VideoDetailsStore";
import HeaderDataStore from "./HeaderDataStore";
import VideoDetailsHeaderDataStore from "./VideoDetailsHeaderDataStore";
import DownloadFileStore from "./DownloadingStore";

const isServer = typeof window === "undefined";
enableStaticRendering(isServer);

export class RootStore {
  UserStore: UserStore;
  AlbumsFolderStore: AlbumsFolderStore;
  ConfigStore: ConfigStore;
  VideoDetailsStore: VideoDetailsStore;
  HeaderDataStore: HeaderDataStore;
  VideoDetailsHeaderDataStore: VideoDetailsHeaderDataStore;
  DownloadFileStore: DownloadFileStore;
  constructor() {
    this.UserStore = new UserStore();
    this.AlbumsFolderStore = new AlbumsFolderStore();
    this.ConfigStore = new ConfigStore();
    this.VideoDetailsStore = new VideoDetailsStore();
    this.HeaderDataStore = new HeaderDataStore();
    this.VideoDetailsHeaderDataStore = new VideoDetailsHeaderDataStore();
    this.DownloadFileStore = new DownloadFileStore();
  }
}

let store: RootStore | null = null;

export function initializeStore(): RootStore {
  if (isServer) return new RootStore();

  if (!store) {
    store = new RootStore();
  }
  return store;
}
