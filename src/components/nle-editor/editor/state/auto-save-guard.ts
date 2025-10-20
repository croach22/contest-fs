type Listener = () => void;

let blockerCount = 0;
const listeners = new Set<Listener>();

const notify = () => {
  for (const listener of listeners) {
    listener();
  }
};

export const hasAutoSaveBlockers = () => blockerCount > 0;

export const subscribeAutoSaveBlockers = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const addAutoSaveBlocker = () => {
  blockerCount += 1;
  notify();
  let released = false;

  return () => {
    if (released) {
      return;
    }
    released = true;
    blockerCount = Math.max(0, blockerCount - 1);
    notify();
  };
};

export const runWithAutoSaveBlocker = async <T>(
  fn: () => Promise<T>,
): Promise<T> => {
  const release = addAutoSaveBlocker();
  try {
    return await fn();
  } finally {
    release();
  }
};
