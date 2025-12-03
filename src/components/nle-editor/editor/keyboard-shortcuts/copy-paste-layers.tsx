import { PlayerRef } from "@remotion/player";
import React, { useCallback, useEffect } from "react";
import { addAsset } from "../assets/add-asset";
import { copyToClipboard } from "../clipboard/copy-to-clipboard";
import { parseItemsFromClipboardTextHtml } from "../clipboard/parse-items";
import {
  FEATURE_COPY_LAYERS,
  FEATURE_CUT_LAYERS,
  FEATURE_PASTE_ASSETS,
  FEATURE_PASTE_TEXT,
} from "../flags";
import { createTextItem } from "../items/text/create-text-item";
import { addItem } from "../state/actions/add-item";
import { cutItems } from "../state/actions/cut-items";
import { pasteItems } from "../state/actions/paste-items";
import { isEventTargetInputElement } from "../utils/is-event-target-input-element";
import { getMainTrackIndex } from "../utils/magnetic-timeline";
import { truthy } from "../utils/truthy";
import { useCurrentStateAsRef, useWriteContext } from "../utils/use-context";

export const CopyPasteLayers: React.FC<{
  playerRef: React.RefObject<PlayerRef | null>;
}> = ({ playerRef }) => {
  const timelineWriteContext = useWriteContext();
  const { setState } = timelineWriteContext;
  const state = useCurrentStateAsRef();

  const performCopy = useCallback(
    async (e: ClipboardEvent, itemIdsOverride?: string[]) => {
      if (!e.clipboardData) {
        return;
      }

      const currentState = state.current;
      if (!currentState) {
        return;
      }

      const { selectedItems } = currentState;
      const idsToCopy =
        itemIdsOverride && itemIdsOverride.length > 0
          ? itemIdsOverride
          : selectedItems;

      if (idsToCopy.length === 0) {
        return;
      }

      const itemsToCopy = idsToCopy
        .map((s) => currentState.undoableState.items[s])
        .filter(truthy);

      if (itemsToCopy.length === 0) {
        return;
      }

      e.preventDefault();
      copyToClipboard(itemsToCopy);
    },
    [state],
  );

  const handleCopy = useCallback(
    async (e: ClipboardEvent) => {
      // Avoid interfering with native copy in input elements
      if (isEventTargetInputElement(e)) {
        return;
      }

      performCopy(e);
    },
    [performCopy],
  );

  const getMainTrackItemsAtCurrentFrame = useCallback((): string[] => {
    const currentState = state.current;
    if (!currentState) {
      return [];
    }

    const frame = playerRef.current?.getCurrentFrame();
    if (typeof frame !== "number") {
      return [];
    }

    const tracks = currentState.undoableState.tracks;
    if (tracks.length === 0) {
      return [];
    }

    const mainTrack = tracks[getMainTrackIndex(tracks)];
    if (!mainTrack) {
      return [];
    }

    return mainTrack.items.filter((itemId) => {
      const item = currentState.undoableState.items[itemId];
      if (!item) {
        return false;
      }
      const start = item.from;
      const end = start + item.durationInFrames;
      return frame >= start && frame < end;
    });
  }, [playerRef, state]);

  const handleCut = useCallback(
    async (e: ClipboardEvent) => {
      // Avoid interfering with native cut in input elements
      if (isEventTargetInputElement(e)) {
        return;
      }

      const currentState = state.current;
      if (!currentState) {
        return;
      }

      const { selectedItems } = currentState;
      const fallbackItems =
        selectedItems.length === 0 ? getMainTrackItemsAtCurrentFrame() : [];
      const itemsToCut =
        selectedItems.length > 0 ? selectedItems : fallbackItems;

      if (itemsToCut.length === 0) {
        return;
      }

      performCopy(e, itemsToCut);

      setState({
        update: (prev) => cutItems(prev, itemsToCut),
        commitToUndoStack: true,
      });
    },
    [getMainTrackItemsAtCurrentFrame, performCopy, setState, state],
  );

  const handlePaste = useCallback(
    async (e: ClipboardEvent) => {
      // Avoid overriding paste inside form fields
      if (isEventTargetInputElement(e)) {
        return;
      }
      if (!e.clipboardData) {
        return;
      }

      e.preventDefault();

      if (e.clipboardData.types.includes("text/html")) {
        const text = e.clipboardData.getData("text/html");
        const parsedAsItems = parseItemsFromClipboardTextHtml(text);
        if (parsedAsItems) {
          setState({
            update: (prev) =>
              pasteItems({
                state: prev,
                copiedItems: parsedAsItems,
                from: playerRef.current?.getCurrentFrame() ?? 0,
                position: null,
              }),
            commitToUndoStack: true,
          });
          return;
        }
      }
      const text = e.clipboardData.getData("text/plain");

      if (FEATURE_PASTE_TEXT && text.trim() !== "") {
        const currentState = state.current;
        if (!currentState) {
          return;
        }

        const { compositionWidth, compositionHeight } =
          currentState.undoableState;
        const item = await createTextItem({
          xOnCanvas: compositionWidth / 2,
          yOnCanvas: compositionHeight / 2,
          from: playerRef.current?.getCurrentFrame() ?? 0,
          text,
          align: "center",
        });

        setState({
          update: (prev) =>
            addItem({
              state: prev,
              item,
              select: true,
              position: { type: "front" },
            }),
          commitToUndoStack: true,
        });
        return;
      }

      const currentState = state.current;
      if (!currentState) {
        return;
      }

      const fps = currentState.undoableState.fps;
      const tracks = currentState.undoableState.tracks;

      const hasFiles = e.clipboardData.types.includes("Files");
      if (hasFiles && FEATURE_PASTE_ASSETS) {
        const { compositionHeight, compositionWidth } =
          currentState.undoableState;
        for (const file of e.clipboardData.files) {
          await addAsset({
            file,
            compositionHeight,
            compositionWidth,
            fps,
            tracks,
            timelineWriteContext: timelineWriteContext,
            playerRef,
            dropPosition: null,
            filename: file.name,
          });
        }
        return;
      }
    },
    [playerRef, setState, timelineWriteContext, state],
  );

  useEffect(() => {
    if (!FEATURE_COPY_LAYERS) {
      return;
    }

    document.addEventListener("copy", handleCopy);
    document.addEventListener("paste", handlePaste);

    return () => {
      document.removeEventListener("copy", handleCopy);
      document.removeEventListener("paste", handlePaste);
    };
  }, [handleCopy, handleCut, handlePaste]);

  useEffect(() => {
    if (!FEATURE_CUT_LAYERS) {
      return;
    }

    document.addEventListener("cut", handleCut);

    return () => {
      document.removeEventListener("cut", handleCut);
    };
  }, [handleCut]);

  return null;
};
