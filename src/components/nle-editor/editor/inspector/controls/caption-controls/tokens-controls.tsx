import { Caption } from "@remotion/captions";
import React, { useCallback, useMemo } from "react";
import { CaptionAsset } from "../../../assets/assets";
import { CaptionsItem } from "../../../items/captions/captions-item-type";
import {
  useAssetFromAssetId,
  useFps,
  useWriteContext,
} from "../../../utils/use-context";
import { InspectorLabel } from "../../components/inspector-label";
import { InspectorSection } from "../../components/inspector-section";
import { EditCaptionLine } from "./edit-caption-line";

export const TokensControls: React.FC<{
  item: CaptionsItem;
}> = ({ item }) => {
  const { setState } = useWriteContext();
  const { fps } = useFps();
  const captionAsset = useAssetFromAssetId(item.assetId) as CaptionAsset;
  const allCaptions = captionAsset.captions;

  const captions = useMemo(() => {
    const startTimeMs = item.captionStartInSeconds * 1000;
    const endTimeMs = startTimeMs + (item.durationInFrames / fps) * 1000;

    return allCaptions.filter((caption) => {
      return caption.startMs >= startTimeMs && caption.endMs <= endTimeMs;
    });
  }, [allCaptions, item.captionStartInSeconds, item.durationInFrames, fps]);

  const onChange = useCallback(
    (text: string, startMs: number, endMs: number, index: number) => {
      setState({
        update: (state) => {
          // Find the actual index in allCaptions array
          const captionToUpdate = captions[index];
          const actualIndex = allCaptions.findIndex(
            (c) =>
              c.startMs === captionToUpdate.startMs &&
              c.endMs === captionToUpdate.endMs,
          );

          const updatedCaptions = allCaptions.map(
            (caption: Caption, idx: number) => {
              if (idx === actualIndex) {
                return {
                  ...caption,
                  text,
                  startMs,
                  endMs,
                };
              }
              return caption;
            },
          );

          // Update the asset in the state
          return {
            ...state,
            undoableState: {
              ...state.undoableState,
              assets: {
                ...state.undoableState.assets,
                [item.assetId]: {
                  ...state.undoableState.assets[item.assetId],
                  captions: updatedCaptions,
                } as CaptionAsset,
              },
            },
          };
        },
        commitToUndoStack: true,
      });
    },
    [setState, item.assetId, captions, allCaptions],
  );

  return (
    <InspectorSection>
      <div className="flex justify-between">
        <InspectorLabel>Tokens</InspectorLabel>
        <div className="text-xs text-neutral-300">{captions.length}</div>
      </div>
      <div className="flex flex-col gap-2">
        {captions.map((caption: Caption, i: number) => {
          return (
            <EditCaptionLine
              key={i}
              onChange={onChange}
              index={i}
              caption={caption}
            />
          );
        })}
      </div>

      {captions.length === 0 && (
        <div className="py-4 text-center">
          <p className="text-sm text-neutral-300">No captions</p>
        </div>
      )}
    </InspectorSection>
  );
};
