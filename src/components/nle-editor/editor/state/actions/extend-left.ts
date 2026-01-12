import { getAssetStartInSeconds } from "../../assets/utils";
import { getItemPlaybackRate } from "../../items/get-item-playback-rate";
import { EditorStarterItem } from "../../items/item-type";
import { clampFadeDurations } from "../../timeline/timeline-item/timeline-item-extend-handles/clamp-fade-duration";
import { clamp } from "../../utils/clamp";
import { updateItemTimings } from "./update-item-timings";
import { updateAssetStartDurationOfItem } from "./update-start-duration";

export const getMinimumFromWhenExtendingLeftBasedOnPreviousItem = ({
  trackItemsSorted,
  items,
  itemIndex,
}: {
  trackItemsSorted: string[];
  items: Record<string, EditorStarterItem>;
  itemIndex: number;
}) => {
  const previousItem = trackItemsSorted[itemIndex - 1];
  const previousItemEnd = previousItem
    ? items[previousItem].from + items[previousItem].durationInFrames
    : 0;
  return previousItemEnd;
};

export const getMinimumFromWhenExtendingLeftBasedOnAsset = ({
  fps,
  prevItem,
}: {
  fps: number;
  prevItem: EditorStarterItem;
}) => {
  const assetStartInSeconds = getAssetStartInSeconds(prevItem);

  if (assetStartInSeconds === null) {
    return null;
  }

  const playbackRate = getItemPlaybackRate(prevItem);

  const availableFrames = (assetStartInSeconds * fps) / playbackRate;

  return Math.round(prevItem.from - availableFrames);
};

export const getMinimumFromWhenExtendingLeft = ({
  trackItemsSorted,
  items,
  itemIndex,
  fps,
  prevItem,
  ignoreTrackBlocking = false,
}: {
  trackItemsSorted: string[];
  items: Record<string, EditorStarterItem>;
  itemIndex: number;
  fps: number;
  prevItem: EditorStarterItem;
  ignoreTrackBlocking?: boolean;
}) => {
  const minimumFromBasedOnPreviousItem = ignoreTrackBlocking
    ? Number.NEGATIVE_INFINITY
    : getMinimumFromWhenExtendingLeftBasedOnPreviousItem({
        trackItemsSorted,
        items,
        itemIndex,
      });
  const minimumFromBasedOnAsset = getMinimumFromWhenExtendingLeftBasedOnAsset({
    fps,
    prevItem,
  });

  return Math.max(
    minimumFromBasedOnPreviousItem,
    minimumFromBasedOnAsset ?? Number.NEGATIVE_INFINITY,
  );
};

export const extendLeft = ({
  prevItem,
  offsetInFrames,
  trackItemsSorted,
  itemIndex,
  initialFrom,
  fps,
  items,
  initialDurationInFrames,
  pixelsPerFrame,
  ignoreTrackBlocking = false,
}: {
  prevItem: EditorStarterItem;
  offsetInFrames: number;
  trackItemsSorted: string[];
  itemIndex: number;
  initialFrom: number;
  fps: number;
  items: Record<string, EditorStarterItem>;
  initialDurationInFrames: number;
  pixelsPerFrame: number;
  ignoreTrackBlocking?: boolean;
}): EditorStarterItem => {
  const minStart = getMinimumFromWhenExtendingLeft({
    trackItemsSorted,
    items,
    itemIndex,
    fps,
    prevItem,
    ignoreTrackBlocking,
  });

  const maxStart = initialFrom + initialDurationInFrames - 1;

  const nextFrom = clamp({
    value: initialFrom + offsetInFrames,
    min: minStart,
    max: maxStart,
  });
  const nextDurationInFrames = initialFrom + initialDurationInFrames - nextFrom;

  const updatedTimings = updateItemTimings({
    item: prevItem,
    newDurationInFrames: nextDurationInFrames,
    newFrom: nextFrom,
  });

  // When shortening from the left, prefer keeping fade-out as-is and clamp fade-in
  const clampedFadeDurations = clampFadeDurations({
    fps,
    item: updatedTimings,
    preferSide: "out",
    pixelsPerFrame,
  });

  const assetStartInSeconds = getAssetStartInSeconds(prevItem);
  const playbackRate = getItemPlaybackRate(prevItem);
  if (assetStartInSeconds === null) {
    return clampedFadeDurations;
  }

  const trimmedFramesDelta = (nextFrom - prevItem.from) * playbackRate;
  const newAssetStartInSeconds = Math.max(
    0,
    assetStartInSeconds + trimmedFramesDelta / fps,
  );

  return updateAssetStartDurationOfItem({
    item: clampedFadeDurations,
    startDurationInSeconds: newAssetStartInSeconds,
  });
};

export const extendLeftWithLockedStart = ({
  prevItem,
  offsetInFrames,
  fps,
  initialDurationInFrames,
  pixelsPerFrame,
  lockedFrom,
}: {
  prevItem: EditorStarterItem;
  offsetInFrames: number;
  fps: number;
  initialDurationInFrames: number;
  pixelsPerFrame: number;
  lockedFrom?: number;
}): EditorStarterItem => {
  const playbackRate = getItemPlaybackRate(prevItem);
  const assetStartInSeconds = getAssetStartInSeconds(prevItem);
  const maxExtendFrames =
    assetStartInSeconds === null
      ? Infinity
      : Math.round((assetStartInSeconds * fps) / playbackRate);

  const extendFrames = clamp({
    value: -offsetInFrames,
    min: 0,
    max: maxExtendFrames,
  });

  const updatedTimings = updateItemTimings({
    item: prevItem,
    newDurationInFrames: initialDurationInFrames + extendFrames,
    newFrom: lockedFrom ?? prevItem.from,
  });

  // We keep the in point fixed, so prefer keeping fade-in and adjust fade-out.
  const clampedFadeDurations = clampFadeDurations({
    fps,
    item: updatedTimings,
    preferSide: "in",
    pixelsPerFrame,
  });

  if (assetStartInSeconds === null) {
    return clampedFadeDurations;
  }

  const newAssetStartInSeconds = Math.max(
    0,
    assetStartInSeconds - (extendFrames * playbackRate) / fps,
  );

  return updateAssetStartDurationOfItem({
    item: clampedFadeDurations,
    startDurationInSeconds: newAssetStartInSeconds,
  });
};
