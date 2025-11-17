import { useCallback, useMemo, useState } from "react";
import { usePlayerScrubContext } from "../../context/player-scrub-context";
import { EditorStarterItem } from "../../items/item-type";
import { isLeftClick } from "../../utils/is-left-click";
import { getItemLeftOffset } from "../../utils/position-utils";
import {
  useAssetIfApplicable,
  useCurrentStateAsRef,
  useFps,
  useSelectedItems,
  useWriteContext,
} from "../../utils/use-context";
import { useTimelineContainerAutoScroll } from "../../utils/use-timeline-container-auto-scroll";
import { onRollingEditHandler } from "../timeline-item/timeline-item-extend-handles/on-rolling-edit-handler";
import { useTimelineSize } from "../utils/use-timeline-size";

export type TimelineItemAdjacency = {
  previous: string;
  next: string;
  from: number;
};

export const ROLLING_EDIT_HANDLE_WIDTH = 4;

export const TimelineTrackRollingEdit: React.FC<{
  adjacency: TimelineItemAdjacency;
  visibleFrames: number;
  top: number;
  height: number;
  allItems: Record<string, EditorStarterItem>;
}> = ({ adjacency, visibleFrames, top, height, allItems }) => {
  const { timelineWidth } = useTimelineSize();
  const { setState } = useWriteContext();
  const stateAsRef = useCurrentStateAsRef();
  const { fps } = useFps();
  const normalizedFps = fps === 0 ? 1 : fps;
  const [isDragging, setIsDragging] = useState(false);
  const playerScrubContext = usePlayerScrubContext();
  const { selectedItems } = useSelectedItems();

  const firstItem = allItems[adjacency.previous];
  const secondItem = allItems[adjacency.next];
  const firstAsset = useAssetIfApplicable(firstItem);
  const secondAsset = useAssetIfApplicable(secondItem);

  // Determine which clip to preview based on selection:
  // - If second item is selected, preview second item
  // - If first item is selected, preview first item
  // - If neither or both are selected, default to first item
  const itemToPreview = useMemo(() => {
    const isFirstSelected = selectedItems.includes(adjacency.previous);
    const isSecondSelected = selectedItems.includes(adjacency.next);

    if (isSecondSelected && !isFirstSelected) {
      return { item: secondItem, asset: secondAsset };
    } else {
      return { item: firstItem, asset: firstAsset };
    }
  }, [
    selectedItems,
    adjacency.previous,
    adjacency.next,
    firstItem,
    secondItem,
    firstAsset,
    secondAsset,
  ]);

  useTimelineContainerAutoScroll({
    isDragging,
    edgeThreshold: 5,
    maxScrollSpeed: 5,
  });

  if (timelineWidth === null) {
    throw new Error("Timeline width is null");
  }

  const left = getItemLeftOffset({
    timelineWidth,
    totalDurationInFrames: visibleFrames,
    from: adjacency.from,
  });

  const style: React.CSSProperties = useMemo(() => {
    return {
      top,
      height,
      left: left - ROLLING_EDIT_HANDLE_WIDTH / 2,
      width: ROLLING_EDIT_HANDLE_WIDTH,
      position: "absolute",
      cursor: "ew-resize",
    };
  }, [height, left, top]);

  const previewMetadata = useMemo(() => {
    if (
      !itemToPreview.asset ||
      itemToPreview.asset.type !== "video" ||
      !itemToPreview.asset.trickplayUrl
    ) {
      return null;
    }
    return {
      trickplayUrl: itemToPreview.asset.trickplayUrl,
      durationInSeconds: itemToPreview.asset.durationInSeconds,
    };
  }, [itemToPreview.asset]);

  const getInitialPreviewTime = useCallback(() => {
    if (itemToPreview.item.type !== "video") {
      return 0;
    }

    // For rolling edits, preview based on which item:
    // - First item: preview the end
    // - Second item: preview the start
    const isFirstItem = itemToPreview.item.id === adjacency.previous;
    if (isFirstItem) {
      return (
        itemToPreview.item.videoStartFromInSeconds +
        itemToPreview.item.durationInFrames / normalizedFps
      );
    } else {
      return itemToPreview.item.videoStartFromInSeconds;
    }
  }, [itemToPreview.item, normalizedFps, adjacency.previous]);

  const startPreview = useCallback(() => {
    if (
      !previewMetadata ||
      !playerScrubContext.isAvailable ||
      itemToPreview.item.type !== "video"
    ) {
      return;
    }

    const initialTime = getInitialPreviewTime();
    const timelineFrame = adjacency.from;

    playerScrubContext.loadSegmentVideo({
      trickplayUrl: previewMetadata.trickplayUrl,
      currentTime: initialTime,
      itemId: itemToPreview.item.id,
      timelineFrame,
    });
    playerScrubContext.updateSegmentTime({
      currentTime: initialTime,
      itemId: itemToPreview.item.id,
      timelineFrame,
    });
  }, [
    previewMetadata,
    playerScrubContext,
    itemToPreview.item,
    getInitialPreviewTime,
    adjacency.from,
  ]);

  const previewCallbacks = useMemo(() => {
    if (!previewMetadata || !playerScrubContext.isAvailable) {
      return undefined;
    }

    return {
      update: ({
        assetTime,
        timelineFrame,
      }: {
        assetTime: number;
        timelineFrame: number;
      }) => {
        playerScrubContext.updateSegmentTime({
          currentTime: assetTime,
          itemId: itemToPreview.item.id,
          timelineFrame,
        });
      },
      close: () => {
        playerScrubContext.closeVideoOverlay();
      },
    };
  }, [playerScrubContext, previewMetadata, itemToPreview.item.id]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isLeftClick(e)) {
        return;
      }
      e.preventDefault();
      e.stopPropagation();

      setIsDragging(true);

      startPreview();

      onRollingEditHandler({
        pointerDownEvent: e,
        setState,
        timelineWidth,
        stateAsRef,
        adjacency,
        height,
        previewCallbacks,
        onDragEnd: () => setIsDragging(false),
      });
    },
    [
      timelineWidth,
      setState,
      stateAsRef,
      adjacency,
      height,
      startPreview,
      previewCallbacks,
    ],
  );

  return <div style={style} onPointerDown={onPointerDown} />;
};
