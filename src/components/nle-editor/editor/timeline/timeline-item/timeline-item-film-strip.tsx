import React, { useMemo } from "react";
import { useSpriteSheets } from "@/hooks/use-sprites";
import KeyframeTile from "@/components/keyframe-tile";
import { VideoItem } from "../../items/video/video-item-type";
import { getVisibleFrames } from "../../utils/get-visible-frames";
import {
  useAssetFromItem,
  useTimelineContext,
} from "../../utils/use-context";
import { useTimelineSize } from "../utils/use-timeline-size";

// May be higher if there is a video item and it has no audio, then it will fill out the item height.
export const FILMSTRIP_HEIGHT_IF_THERE_IS_AUDIO = 46;

function calculateKeyframeTimes({
  fromSeconds,
  toSeconds,
  aspectRatio,
  pxPerSecond,
  height,
  durationOfAssetInSeconds,
}: {
  fromSeconds: number;
  toSeconds: number;
  aspectRatio: number;
  pxPerSecond: number;
  height: number;
  durationOfAssetInSeconds: number;
}): { times: number[]; firstIndex: number } {
  const widthOfOneFrame = Math.round(height * aspectRatio);
  const width = (toSeconds - fromSeconds) * pxPerSecond;
  const framesFitInWidth = Math.ceil(width / widthOfOneFrame + 0.5) + 1;

  const durationOfOneImage = widthOfOneFrame / pxPerSecond;

  // Calculate firstIndex (which frame index corresponds to the first visible frame)
  const getTarget = (i: number) => {
    return fromSeconds + durationOfOneImage * i;
  };

  const fixRounding = (value: number) => {
    if (value % 1 >= 0.49999999) {
      return Math.ceil(value);
    }
    return Math.floor(value);
  };

  const firstIndex = fixRounding(getTarget(0) / durationOfOneImage) - 1;

  const times: number[] = [];
  // Calculate how many frames we need to visually cover from fromSeconds to toSeconds
  // Each frame covers approximately durationOfOneImage, so we need enough frames
  const visualDuration = toSeconds - fromSeconds;
  const framesNeededForDuration = Math.ceil(
    visualDuration / durationOfOneImage,
  );
  const numFrames = Math.max(
    framesFitInWidth + 1,
    framesNeededForDuration + 1,
    3,
  );

  // Clamp toSeconds to not exceed the actual video duration
  const clampedToSeconds = Math.min(toSeconds, durationOfAssetInSeconds);

  for (let i = 0; i < numFrames; i++) {
    const target = getTarget(i);
    const snappedToDuration =
      fixRounding(target / durationOfOneImage) * durationOfOneImage;
    // Center the timestamp within the frame slot (matching WebCodecs: + 0.5 * durationOfOneImage)
    const time = snappedToDuration + 0.5 * durationOfOneImage;

    const clampedTime = Math.max(0, Math.min(time, durationOfAssetInSeconds));

    if (times.length === 0 || clampedTime > times[times.length - 1]) {
      times.push(clampedTime);
    }
  }

  const currentLastTime = times[times.length - 1];
  const lastFrameCoversUpTo = currentLastTime + 0.5 * durationOfOneImage;

  if (
    lastFrameCoversUpTo < clampedToSeconds &&
    currentLastTime < durationOfAssetInSeconds
  ) {
    const idealEndTime = clampedToSeconds - 0.5 * durationOfOneImage;
    const nextFrameTime = Math.max(
      idealEndTime,
      currentLastTime + durationOfOneImage * 0.5,
    );
    const clampedNextFrameTime = Math.min(
      nextFrameTime,
      durationOfAssetInSeconds,
    );

    if (clampedNextFrameTime > currentLastTime) {
      times.push(clampedNextFrameTime);
    }
  }
  return { times, firstIndex };
}

export const TimelineItemFilmStrip: React.FC<{
  readonly item: VideoItem;
  readonly startFrom: number;
  readonly durationInFrames: number;
  readonly fps: number;
  readonly roundedDifference: number;
  readonly height: number;
  readonly playbackRate: number;
}> = ({
  startFrom,
  durationInFrames,
  fps,
  roundedDifference,
  height,
  item,
  playbackRate,
}) => {
  const { timelineWidth } = useTimelineSize();
  const { durationInFrames: totalDurationInFrames } = useTimelineContext();
  const visibleFrames = getVisibleFrames({
    fps: fps,
    totalDurationInFrames,
  });
  if (timelineWidth === null) {
    throw new Error("Timeline width is null");
  }

  const fromSeconds = startFrom / fps;
  const toSeconds = (startFrom + durationInFrames * playbackRate) / fps;
  const pxPerSecond = timelineWidth / (visibleFrames / fps) / playbackRate;

  const asset = useAssetFromItem(item);
  if (asset.type !== "video") {
    throw new Error("Asset is not a video");
  }

  // Hooks must be called unconditionally, so call them even if trickplayUrl is missing
  const { data: sheets, status } = useSpriteSheets(
    asset.trickplayUrl || undefined,
  );

  const aspectRatio = asset.width / asset.height;
  const widthOfOneFrame = Math.round(height * aspectRatio);
  const pxOffset = pxPerSecond * fromSeconds;

  const { times: keyframeTimes, firstIndex } = useMemo(() => {
    if (!asset.trickplayUrl) {
      return { times: [], firstIndex: 0 };
    }
    return calculateKeyframeTimes({
      fromSeconds,
      toSeconds,
      aspectRatio,
      pxPerSecond,
      height,
      durationOfAssetInSeconds: asset.durationInSeconds,
    });
  }, [
    fromSeconds,
    toSeconds,
    aspectRatio,
    pxPerSecond,
    height,
    asset.durationInSeconds,
    asset.trickplayUrl,
  ]);

  // Calculate the total width needed for all frames
  const visualizationWidth = widthOfOneFrame * keyframeTimes.length;

  // Calculate positioning to match WebCodecs implementation
  const virtualOffset = firstIndex * widthOfOneFrame;
  const xOfFirstSlot = virtualOffset - pxOffset - roundedDifference;

  const containerStyle: React.CSSProperties = useMemo(
    () => ({
      height,
      position: "absolute",
      top: 0,
      left: 0,
      width: `${visualizationWidth}px`,
      userSelect: "none",
      pointerEvents: "none",
      marginLeft: xOfFirstSlot,
      display: "flex",
      gap: 0,
    }),
    [height, xOfFirstSlot, visualizationWidth],
  );

  // Return null if no trickplay URL available
  if (!asset.trickplayUrl) {
    return null;
  }

  if (status === "loading") {
    return (
      <div style={containerStyle}>
        <div
          style={{ width: widthOfOneFrame * keyframeTimes.length, height }}
        />
      </div>
    );
  }

  if (status === "error" || !sheets || keyframeTimes.length === 0) {
    return null;
  }

  return (
    <div style={containerStyle}>
      {keyframeTimes.map((time, idx) => (
        <KeyframeTile
          key={`${time}-${idx}`}
          sheets={sheets}
          time={time}
          className="h-full"
          style={{
            width: widthOfOneFrame,
            minWidth: widthOfOneFrame,
            maxWidth: widthOfOneFrame,
            height,
          }}
        />
      ))}
    </div>
  );
};
