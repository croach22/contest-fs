import { FEATURE_LOAD_STATE_FROM_URL } from "../flags";
import { UndoableState } from "./types";

export const getStateFromUrl = (): UndoableState | null => {
  if (!FEATURE_LOAD_STATE_FROM_URL) {
    return null;
  }

  const hash = window.location.hash;
  const state = hash.startsWith("#state=")
    ? hash.slice("#state=".length)
    : null;

  if (!state) {
    return null;
  }

  try {
    const base64Decoded = atob(state);
    const bytes = Uint8Array.from(base64Decoded, (c) => c.charCodeAt(0));
    const unicodeDecoded = new TextDecoder().decode(bytes);
    return JSON.parse(unicodeDecoded);
  } catch {
    return null;
  }
};
