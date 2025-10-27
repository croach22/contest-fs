type Listener = () => void;

let blockerCount = 0;
const listeners = new Set<Listener>();

const validators = new Set<() => boolean>();

const notify = () => {
  for (const listener of listeners) {
    listener();
  }
};

const isValidStateForAutoSave = () => {
  if (blockerCount > 0) {
    return false;
  }

  for (const validator of validators) {
    if (!validator()) {
      return false;
    }
  }

  return true;
};

export const hasAutoSaveBlockers = () => !isValidStateForAutoSave();

export const subscribeAutoSaveBlockers = (listener: Listener) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const registerAutoSaveValidator = (validator: () => boolean) => {
  validators.add(validator);
  notify();
  return () => {
    validators.delete(validator);
    notify();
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
