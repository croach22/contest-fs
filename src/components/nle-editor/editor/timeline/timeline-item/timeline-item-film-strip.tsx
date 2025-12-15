import { VideoItem } from "../../items/video/video-item-type";
import { getVisibleFrames } from "../../utils/get-visible-frames";
import { useAssetFromItem, useTimelineContext } from "../../utils/use-context";
import { useTimelineSize } from "../utils/use-timeline-size";
import { TrickplayFilmStrip } from "./timeline-item-film-strip-trickplay";

export const FILMSTRIP_HEIGHT_IF_THERE_IS_AUDIO = 46;

type TimelineItemFilmStripProps = {
  readonly item: VideoItem;
  readonly startFrom: number;
  readonly durationInFrames: number;
  readonly fps: number;
  readonly roundedDifference: number;
  readonly height: number;
  readonly playbackRate: number;
};

export const TimelineItemFilmStrip = ({
  startFrom,
  durationInFrames,
  fps,
  roundedDifference,
  height,
  item,
  playbackRate,
}: TimelineItemFilmStripProps) => {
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

  if (!asset.trickplayUrl) {
    return null;
  }

  return (
    <TrickplayFilmStrip
      aspectRatio={asset.width / asset.height}
      pxPerSecond={pxPerSecond}
      fromSeconds={fromSeconds}
      toSeconds={toSeconds}
      roundedDifference={roundedDifference}
      height={height}
      item={item}
    />
  );
};
