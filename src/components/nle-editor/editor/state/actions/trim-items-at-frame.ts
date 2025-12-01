import { AudioItem } from "../../items/audio/audio-item-type";
import { CaptionsItem } from "../../items/captions/captions-item-type";
import { GifItem } from "../../items/gif/gif-item-type";
import { ImageItem } from "../../items/image/image-item-type";
import { EditorStarterItem } from "../../items/item-type";
import { SolidItem } from "../../items/solid/solid-item-type";
import { TextItem } from "../../items/text/text-item-type";
import { VideoItem } from "../../items/video/video-item-type";
import { getCanFadeVisual } from "../../utils/fade";
import { ripplePrimaryTrack } from "../../utils/magnetic-timeline";
import { EditorState } from "../types";
import { changeItem } from "./change-item";
import { deleteItems } from "./delete-items";

const clamp = (value: number, min: number, max: number) => {
  return Math.max(min, Math.min(max, value));
};

const secondsFromFrames = (frames: number, fps: number) => {
  return frames / fps;
};

const trimItemStart = ({
  item,
  frame,
  fps,
}: {
  item: EditorStarterItem;
  frame: number;
  fps: number;
}): EditorStarterItem | null => {
  const start = item.from;
  const end = start + item.durationInFrames;

  if (frame <= start) {
    return item;
  }

  if (frame >= end) {
    return null;
  }

  const removedFrames = frame - start;
  const remainingFrames = end - frame;
  const removedSeconds = secondsFromFrames(removedFrames, fps);
  const remainingSeconds = secondsFromFrames(remainingFrames, fps);

  const updated: EditorStarterItem = {
    ...item,
    from: frame,
    durationInFrames: remainingFrames,
  };

  if (item.type === "video") {
    const video = updated as VideoItem;
    const original = item as VideoItem;
    video.videoStartFromInSeconds =
      (original.videoStartFromInSeconds || 0) + removedSeconds;
    video.fadeInDurationInSeconds = 0;
    video.fadeOutDurationInSeconds = clamp(
      video.fadeOutDurationInSeconds,
      0,
      remainingSeconds,
    );
    video.audioFadeInDurationInSeconds = 0;
    video.audioFadeOutDurationInSeconds = clamp(
      video.audioFadeOutDurationInSeconds,
      0,
      remainingSeconds,
    );
  }

  if (item.type === "audio") {
    const audio = updated as AudioItem;
    const original = item as AudioItem;
    audio.audioStartFromInSeconds =
      (original.audioStartFromInSeconds || 0) + removedSeconds;
    audio.audioFadeInDurationInSeconds = 0;
    audio.audioFadeOutDurationInSeconds = clamp(
      audio.audioFadeOutDurationInSeconds,
      0,
      remainingSeconds,
    );
  }

  if (item.type === "gif") {
    const gif = updated as GifItem;
    const original = item as GifItem;
    gif.gifStartFromInSeconds =
      (original.gifStartFromInSeconds || 0) + removedSeconds;
  }

  if (item.type === "captions") {
    const captions = updated as CaptionsItem;
    captions.captionStartInSeconds =
      (item as CaptionsItem).captionStartInSeconds + removedSeconds;
  }

  if (getCanFadeVisual(item)) {
    const visual = updated as
      | VideoItem
      | GifItem
      | TextItem
      | ImageItem
      | SolidItem;
    visual.fadeInDurationInSeconds = 0;
    visual.fadeOutDurationInSeconds = clamp(
      visual.fadeOutDurationInSeconds,
      0,
      remainingSeconds,
    );
  }

  return updated;
};

const trimItemEnd = ({
  item,
  frame,
  fps,
}: {
  item: EditorStarterItem;
  frame: number;
  fps: number;
}): EditorStarterItem | null => {
  const start = item.from;
  const end = start + item.durationInFrames;

  if (frame >= end) {
    return item;
  }

  if (frame <= start) {
    return null;
  }

  const remainingFrames = frame - start;
  const remainingSeconds = secondsFromFrames(remainingFrames, fps);

  const updated: EditorStarterItem = {
    ...item,
    durationInFrames: remainingFrames,
  };

  if (item.type === "video") {
    const video = updated as VideoItem;
    video.fadeOutDurationInSeconds = 0;
    video.fadeInDurationInSeconds = clamp(
      video.fadeInDurationInSeconds,
      0,
      remainingSeconds,
    );
    video.audioFadeOutDurationInSeconds = 0;
    video.audioFadeInDurationInSeconds = clamp(
      video.audioFadeInDurationInSeconds,
      0,
      remainingSeconds,
    );
  }

  if (item.type === "audio") {
    const audio = updated as AudioItem;
    audio.audioFadeOutDurationInSeconds = 0;
    audio.audioFadeInDurationInSeconds = clamp(
      audio.audioFadeInDurationInSeconds,
      0,
      remainingSeconds,
    );
  }

  if (getCanFadeVisual(item)) {
    const visual = updated as
      | VideoItem
      | GifItem
      | TextItem
      | ImageItem
      | SolidItem;
    visual.fadeOutDurationInSeconds = 0;
    visual.fadeInDurationInSeconds = clamp(
      visual.fadeInDurationInSeconds,
      0,
      remainingSeconds,
    );
  }

  return updated;
};

export const trimItemsAtFrame = ({
  state,
  frame,
  direction,
  itemIds,
}: {
  state: EditorState;
  frame: number;
  direction: "left" | "right";
  itemIds: string[];
}): EditorState => {
  const roundedFrame = Math.max(0, Math.round(frame));

  let newState = state;
  const deletedIds: string[] = [];

  for (const itemId of itemIds) {
    const currentItem = newState.undoableState.items[itemId];
    if (!currentItem) {
      continue;
    }

    const trimmed =
      direction === "left"
        ? trimItemStart({
            item: currentItem,
            frame: roundedFrame,
            fps: newState.undoableState.fps,
          })
        : trimItemEnd({
            item: currentItem,
            frame: roundedFrame,
            fps: newState.undoableState.fps,
          });

    if (trimmed === null) {
      deletedIds.push(itemId);
      continue;
    }

    newState = changeItem(newState, itemId, () => trimmed);
  }

  if (deletedIds.length > 0) {
    newState = deleteItems(newState, deletedIds);
  }

  return ripplePrimaryTrack({ state: newState });
};
