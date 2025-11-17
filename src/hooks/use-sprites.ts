import { SpriteSheet, loadSpriteSheets } from "@/utils/trickplay";
import { useEffect, useState } from "react";

type Status = "idle" | "loading" | "ready" | "error";

interface SheetState<T> {
  status: Status;
  data: T | null;
  error: Error | null;
}

// This avoids duplicate network fetches while the tab is open
const sheetCache = new Map<string, Promise<SpriteSheet[]>>();

const getOrCreateSheetPromise = (trickUrl: string) => {
  let p = sheetCache.get(trickUrl);
  if (!p) {
    p = loadSpriteSheets(trickUrl);
    sheetCache.set(trickUrl, p);
  }
  return p;
};

export const prefetchSpriteSheets = (trickUrl: string | undefined) => {
  if (!trickUrl) {
    return;
  }

  return getOrCreateSheetPromise(trickUrl).catch(() => {
    // Ignore errors for prefetch – hook will surface them if needed
  });
};

// Multi-sheet hook
export function useSpriteSheets(
  trickUrl: string | undefined,
): SheetState<SpriteSheet[]> {
  const [state, setState] = useState<SheetState<SpriteSheet[]>>({
    status: trickUrl ? "loading" : "idle",
    data: null,
    error: null,
  });

  useEffect(() => {
    if (!trickUrl) return;

    getOrCreateSheetPromise(trickUrl)
      .then((sheets) =>
        setState({ status: "ready", data: sheets, error: null }),
      )
      .catch((err) => setState({ status: "error", data: null, error: err }));
  }, [trickUrl]);

  return state;
}

// Legacy single-sheet hook – returns the FIRST sheet
export function useSpriteMeta(
  trickUrl: string | undefined,
): SheetState<SpriteSheet> {
  const { status, data, error } = useSpriteSheets(trickUrl);

  return {
    status,
    data: data ? data[0] : null, // first sheet = legacy SpriteMeta
    error,
  };
}

export type SpriteMeta = SpriteSheet;
