"use client";
import React, { useEffect, useRef, useSyncExternalStore } from "react";
import { saveState } from "./state/persistance";
import { useFullState } from "./utils/use-context";
import { hasUploadingAssets } from "./utils/upload-status";
import {
  hasAutoSaveBlockers,
  subscribeAutoSaveBlockers,
} from "./state/auto-save-guard";

export const AutoSave: React.FC<{
  delay?: number;
  onSave?: (modifiedTime: string) => void;
}> = ({ delay = 1500, onSave }) => {
  const state = useFullState();
  const lastSavedJson = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoSaveBlocked = useSyncExternalStore(
    subscribeAutoSaveBlockers,
    hasAutoSaveBlockers,
    hasAutoSaveBlockers,
  );

  useEffect(() => {
    if (!state.initialized || autoSaveBlocked) {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      return;
    }

    const json = JSON.stringify(state.undoableState);

    // If nothing changed, skip
    if (lastSavedJson.current === json) return;

    // Don't save while assets upload; schedule when status changes
    if (hasUploadingAssets(state.assetStatus)) {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      return;
    }

    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const result = await saveState(state.undoableState, state.assetStatus);
        lastSavedJson.current = json;
        // eslint-disable-next-line no-console
        if (result?.modified_time && onSave) {
          onSave(result.modified_time);
        }
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn("AutoSave skipped:", e);
      }
    }, delay);

    return () => {
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
    };
  }, [
    state.undoableState,
    state.assetStatus,
    state.initialized,
    delay,
    autoSaveBlocked,
    onSave,
  ]);

  return null;
};
