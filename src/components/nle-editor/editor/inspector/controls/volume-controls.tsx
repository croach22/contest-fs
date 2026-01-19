import React, { memo, useCallback, useMemo } from "react";
import { AudioItem } from "../../items/audio/audio-item-type";
import { VideoItem } from "../../items/video/video-item-type";
import { Slider } from "../../slider";
import { changeItem } from "../../state/actions/change-item";
import { changeItems } from "../../state/actions/change-items";
import { MAX_VOLUME_DB, MIN_VOLUME_DB } from "../../utils/decibels";
import { useWriteContext } from "../../utils/use-context";
import { InspectorSubLabel } from "../components/inspector-label";

const VolumeControlsUnmemoized: React.FC<{
  decibelAdjustment: number;
  itemId?: string;
  itemIds?: string[];
}> = ({ decibelAdjustment, itemId, itemIds }) => {
  const { setState } = useWriteContext();
  const resolvedItemIds = useMemo(() => {
    if (itemIds?.length) {
      return itemIds;
    }
    return itemId ? [itemId] : [];
  }, [itemIds, itemId]);

  const setVolume = useCallback(
    (newDecibelAdjustment: number, commitToUndoStack: boolean) => {
      if (!resolvedItemIds.length) {
        return;
      }

      setState({
        update: (state) => {
          const updateItem = (i: AudioItem | VideoItem) => {
            if (i.decibelAdjustment === newDecibelAdjustment) {
              return i;
            }
            return {
              ...i,
              decibelAdjustment: newDecibelAdjustment,
            };
          };

          return resolvedItemIds.length === 1
            ? changeItem(state, resolvedItemIds[0], (i) =>
                updateItem(i as AudioItem | VideoItem),
              )
            : changeItems(state, resolvedItemIds, (i) =>
                updateItem(i as AudioItem | VideoItem),
              );
        },
        commitToUndoStack,
      });
    },
    [setState, resolvedItemIds],
  );

  const handleSliderChange = useCallback(
    (value: number, commitToUndoStack: boolean) => {
      setVolume(value, commitToUndoStack);
    },
    [setVolume],
  );

  return (
    <div>
      <InspectorSubLabel>Volume</InspectorSubLabel>
      <div className="flex w-full items-center gap-3">
        <Slider
          value={decibelAdjustment}
          onValueChange={handleSliderChange}
          min={MIN_VOLUME_DB}
          max={MAX_VOLUME_DB}
          step={0.5}
          className="flex-1"
          title={`Volume: ${decibelAdjustment.toFixed(1)} db`}
        />
        <div className="min-w-[50px] text-right text-xs text-white/75">
          {decibelAdjustment.toFixed(1)} dB
        </div>
      </div>
    </div>
  );
};

export const VolumeControls = memo(VolumeControlsUnmemoized);
