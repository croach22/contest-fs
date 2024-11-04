import { enableStaticRendering } from 'mobx-react-lite';

const isServer = typeof window === 'undefined';
enableStaticRendering(isServer);

export class RootStore {

  constructor() {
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