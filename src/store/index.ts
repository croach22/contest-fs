import { enableStaticRendering } from "mobx-react-lite";
import OrganizationContentStore from "./OrganizationContentStore";
import AlbumsFolderStore from "./AlbumsFolderStore";
import AuthCheckStore from "./AuthStore";

const isServer = typeof window === "undefined";
enableStaticRendering(isServer);

export class RootStore {
  AuthCheckStore: AuthCheckStore;
  OrganizationContentStore: OrganizationContentStore;
  AlbumsFolderStore: AlbumsFolderStore;
  constructor() {
    this.AuthCheckStore = new AuthCheckStore();
    this.OrganizationContentStore = new OrganizationContentStore();
    this.AlbumsFolderStore = new AlbumsFolderStore();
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
