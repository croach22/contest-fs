import { Caption } from "@remotion/captions";
import React, { useCallback, useMemo, useState } from "react";
import { CaptionAsset } from "../../../assets/assets";
import { CaptionsItem } from "../../../items/captions/captions-item-type";
import {
  useAssetFromAssetId,
  useFps,
  useWriteContext,
} from "../../../utils/use-context";
import { InspectorLabel } from "../../components/inspector-label";
import { InspectorSection } from "../../components/inspector-section";

export const FullTextEditor: React.FC<{
  item: CaptionsItem;
}> = ({ item }) => {
  const { setState } = useWriteContext();
  const { fps } = useFps();
  const captionAsset = useAssetFromAssetId(item.assetId) as CaptionAsset;
  const allCaptions = captionAsset.captions;

  // Filter to only captions within this item's time range
  const captions = useMemo(() => {
    const startTimeMs = item.captionStartInSeconds * 1000;
    const endTimeMs = startTimeMs + (item.durationInFrames / fps) * 1000;

    return allCaptions.filter((caption) => {
      return caption.startMs >= startTimeMs && caption.endMs <= endTimeMs;
    });
  }, [allCaptions, item.captionStartInSeconds, item.durationInFrames, fps]);

  // Concatenate all caption text (captions already have space prefixes)
  const fullText = useMemo(() => {
    return captions
      .map((c) => c.text)
      .join("")
      .trim();
  }, [captions]);

  const [editedText, setEditedText] = useState(fullText);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  // Update local state when captions change
  React.useEffect(() => {
    setEditedText(fullText);
  }, [fullText]);

  // Auto-resize textarea based on content
  React.useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height =
        textareaRef.current.scrollHeight + "px";
    }
  }, [editedText]);

  const onTextChange = useCallback(
    (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setEditedText(e.target.value);
    },
    [],
  );

  const onBlur = useCallback(() => {
    // Redistribute the edited text across existing caption segments
    // preserving the timing structure and space prefixes

    if (captions.length === 0) return;

    // Detect if the original text started with a space (for non-first captions)
    const startsWithSpace = fullText.startsWith(" ");

    // Trim and split into words
    const newWords = editedText
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 0);
    const totalWords = newWords.length;

    if (totalWords === 0) return;

    // Calculate how many words per caption segment
    const wordsPerSegment = totalWords / captions.length;

    setState({
      update: (state) => {
        const updatedCaptions = [...allCaptions];

        captions.forEach((originalCaption, segmentIndex) => {
          // Find this caption in the full array
          const fullArrayIndex = allCaptions.findIndex(
            (c) =>
              c.startMs === originalCaption.startMs &&
              c.endMs === originalCaption.endMs,
          );

          if (fullArrayIndex === -1) return;

          // Calculate word range for this segment
          const startWordIndex = Math.floor(segmentIndex * wordsPerSegment);
          const endWordIndex =
            segmentIndex === captions.length - 1
              ? totalWords // Last segment gets remaining words
              : Math.floor((segmentIndex + 1) * wordsPerSegment);

          const segmentWords = newWords.slice(startWordIndex, endWordIndex);

          // Add space prefix based on position in full array
          // First caption in entire asset has no space prefix, all others do
          const isFirstCaptionInAsset = fullArrayIndex === 0;
          const newText = isFirstCaptionInAsset
            ? segmentWords.join(" ")
            : " " + segmentWords.join(" ");

          updatedCaptions[fullArrayIndex] = {
            ...originalCaption,
            text: newText,
          };
        });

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
  }, [editedText, captions, allCaptions, setState, item.assetId, fullText]);

  const onKeyDown = useCallback((e: React.KeyboardEvent) => {
    e.stopPropagation();
  }, []);

  return (
    <textarea
      ref={textareaRef}
      className="editor-starter-field w-full rounded px-2 py-1 text-sm text-neutral-300 placeholder-white/40 transition-colors outline-none resize-none overflow-hidden"
      value={editedText}
      onChange={onTextChange}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      rows={1}
      placeholder="Edit caption text..."
    />
  );
};
