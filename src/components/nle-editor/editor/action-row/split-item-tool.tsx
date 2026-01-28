import { PlayerRef } from "@remotion/player";
import React, { useCallback, useMemo } from "react";
import { ScissorsIcon } from "../icons/scissors";
import { TrimLeftIcon } from "../icons/trim-left";
import { TrimRightIcon } from "../icons/trim-right";
import { getMainTrackIndex } from "../utils/magnetic-timeline";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { splitItem } from "../state/actions/split-item";
import { trimItemsAtFrame } from "../state/actions/trim-items-at-frame";
import {
  useAllItems,
  useSelectedItems,
  useTracks,
  useWriteContext,
} from "../utils/use-context";
import { useTimelinePosition } from "../utils/use-timeline-position";

export function SplitItemTool({
  playerRef,
}: {
  playerRef: React.RefObject<PlayerRef | null>;
}) {
  const timelineWriteContext = useWriteContext();

  const { selectedItems } = useSelectedItems();
  const { items } = useAllItems();
  const { tracks } = useTracks();

  const currentFrame = useTimelinePosition({ playerRef });

  const selectedItemsAtFrame = useMemo(() => {
    return selectedItems.filter((itemId) => {
      const item = items[itemId];
      if (!item) {
        return false;
      }

      if (item.durationInFrames <= 1) {
        return false;
      }

      const start = item.from;
      const end = start + item.durationInFrames;
      return currentFrame > start && currentFrame < end;
    });
  }, [currentFrame, items, selectedItems]);

  const fallbackRowItem = useMemo(() => {
    const mainTrack = tracks[getMainTrackIndex(tracks)];
    const primaryTrack = mainTrack ?? tracks[0];
    if (!primaryTrack) {
      return null;
    }

    for (const itemId of primaryTrack.items) {
      const item = items[itemId];
      if (!item || item.durationInFrames <= 1) {
        continue;
      }

      const start = item.from;
      const end = start + item.durationInFrames;
      if (currentFrame > start && currentFrame < end) {
        return itemId;
      }
    }

    return null;
  }, [currentFrame, items, tracks]);

  const itemsToSplit = useMemo(() => {
    if (selectedItemsAtFrame.length > 0) {
      return selectedItemsAtFrame;
    }

    return fallbackRowItem ? [fallbackRowItem] : [];
  }, [fallbackRowItem, selectedItemsAtFrame]);

  const canSplit = itemsToSplit.length > 0;

  const handleTrim = useCallback(
    (direction: "left" | "right") => {
      if (!canSplit) {
        return;
      }

      timelineWriteContext.setState({
        update: (state) =>
          trimItemsAtFrame({
            state,
            frame: currentFrame,
            direction,
            itemIds: itemsToSplit,
          }),
        commitToUndoStack: true,
      });
    },
    [canSplit, currentFrame, itemsToSplit, timelineWriteContext],
  );

  const handleSplitClip = useCallback(() => {
    if (!canSplit) return;

    timelineWriteContext.setState({
      update: (state) => {
        let newState = state;
        for (const itemId of itemsToSplit) {
          const item = items[itemId];
          if (!item) continue;

          const itemStart = item.from;
          const itemEnd = itemStart + item.durationInFrames;

          if (currentFrame <= itemStart || currentFrame >= itemEnd) {
            continue;
          }

          newState = splitItem({
            state: newState,
            idToSplit: itemId,
            framePosition: currentFrame,
          });
        }
        return newState;
      },
      commitToUndoStack: true,
    });
  }, [canSplit, timelineWriteContext, itemsToSplit, items, currentFrame]);

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex items-center gap-2">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => handleTrim("left")}
              disabled={!canSplit}
              className="editor-starter-focus-ring flex h-10 w-10 cursor-pointer items-center justify-center text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              title="Trim Left"
              aria-label="Trim Clip Left"
            >
              <TrimLeftIcon className="w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent className="border border-white/10 bg-editor-starter-panel text-neutral-200 shadow-lg">
            Trim Left (Q)
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={handleSplitClip}
              disabled={!canSplit}
              className="editor-starter-focus-ring flex h-10 w-10 cursor-pointer items-center justify-center text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              title="Split Clip at Playhead"
              aria-label="Split Clip at Playhead"
            >
              <ScissorsIcon className="w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent className="border border-white/10 bg-editor-starter-panel text-neutral-200 shadow-lg">
            Split (Ctrl/Cmd+B)
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => handleTrim("right")}
              disabled={!canSplit}
              className="editor-starter-focus-ring flex h-10 w-10 cursor-pointer items-center justify-center text-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              title="Trim Right"
              aria-label="Trim Clip Right"
            >
              <TrimRightIcon className="w-4" />
            </button>
          </TooltipTrigger>
          <TooltipContent className="border border-white/10 bg-editor-starter-panel text-neutral-200 shadow-lg">
            Trim Right (W)
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  );
}
