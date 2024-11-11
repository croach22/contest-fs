import { enableStaticRendering } from 'mobx-react-lite';
import AuthStore from './AuthStore';
import OrganizationContentStore from './OrganizationContentStore';

const isServer = typeof window === 'undefined';
enableStaticRendering(isServer);

export class RootStore {
    authStore:AuthStore
    OrganizationContentStore:OrganizationContentStore
  constructor() {
    this.authStore = new AuthStore();
    this.OrganizationContentStore = new OrganizationContentStore()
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