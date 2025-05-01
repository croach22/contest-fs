/* hooks/useSpriteMeta.ts --------------------------------------------------- */
import { SpriteMeta, loadSpriteMeta } from '@/utils/trickplay';
import { useEffect, useState } from "react";

type Status = "idle" | "loading" | "ready" | "error";

interface SpriteState {
  status: Status;
  sprite: SpriteMeta | null;
  error: Error | null;
}

/* ────────────────────────────────────────────────────────────────────────────
   A tiny in-memory cache keyed by the *main* HLS url (or asset ID)
   This avoids duplicate network fetches while the tab is open.
   ────────────────────────────────────────────────────────────────────────── */
const spriteCache = new Map<string, Promise<SpriteMeta>>();

export function useSpriteMeta(
  trickUrl: string | undefined,
): SpriteState {
  const [state, setState] = useState<SpriteState>({
    status: trickUrl ? "loading" : "idle",
    sprite: null,
    error : null,
  });

  useEffect(() => {
    console.log(`useSpriteMeta(${trickUrl})`);
    if (!trickUrl) return;         // nothing to do yet

    let promise = spriteCache.get(trickUrl);
    if (!promise) {
      promise = loadSpriteMeta(trickUrl);
      spriteCache.set(trickUrl, promise);
    }

    promise
      .then((meta) => {
        console.log(meta)
        
        setState({ status: "ready", sprite: meta, error: null })
      })
      .catch((err) =>
        setState({ status: "error", sprite: null, error: err }),
      );
  }, [trickUrl]);

  return state;
}
