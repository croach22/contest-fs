import React, { useMemo, useRef } from "react";
import type { VideoSegment } from "@/types/scene";
import { useSpriteSheets } from "@/hooks/use-sprites";
import useContainerWidth from "@/hooks/use-container-width";
import KeyframeTile from "@/components/keyframe-tile";

interface StoryboardTimelineClipProps {
  segment: VideoSegment;
}

function StoryboardTimelineClip({
  segment,
}: StoryboardTimelineClipProps) {
  const ref = useRef<HTMLDivElement>(null);
  const containerWidth = useContainerWidth(ref);
  const clipDuration = segment.end_time - segment.start_time;
  const { data: sheets } = useSpriteSheets(
    segment.photos?.variants?.hls?.trickplay?.video_url,
  );

  // Calculate pixels per second based on container width and duration
  // Similar to timeline-clip.tsx but without zoom
  const pixelsPerSecond = useMemo(() => {
    if (containerWidth === 0 || clipDuration <= 0) return 50; // fallback
    return containerWidth / clipDuration;
  }, [containerWidth, clipDuration]);

  // Calculate frame count similar to timeline-clip.tsx
  // frameCount is based on: clipDuration and pixelPerSecond.
  // each keyframe is 50px wide, so we calculate how many keyframes fit in the clip duration
  const frameCount = useMemo(() => {
    if (clipDuration <= 0) return 1;
    return Math.max(1, Math.ceil((clipDuration * pixelsPerSecond) / 50));
  }, [clipDuration, pixelsPerSecond]);

  // Calculate keyframe times based on the segment duration
  const keyframeTimes = useMemo(() => {
    const times: number[] = [];
    if (frameCount <= 0 || clipDuration <= 0) return times;
    for (let i = 0; i < frameCount; i++) {
      const time = segment.start_time + (i * clipDuration) / frameCount;
      times.push(time);
    }
    return times;
  }, [frameCount, clipDuration, segment.start_time]);

  if (!sheets || sheets.length === 0) {
    return (
      <div
        ref={ref}
        className="w-full bg-neutral-900 rounded border border-neutral-700 flex items-center justify-center h-20"
      >
        <span className="text-xs text-neutral-500">No preview</span>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className="w-full bg-neutral-900 rounded border border-neutral-700 overflow-hidden h-20"
    >
      <div className="flex w-full h-full items-center gap-0 overflow-hidden">
        {keyframeTimes.map((time, idx) => (
          <KeyframeTile
            key={idx}
            sheets={sheets}
            time={time}
            className="h-full"
            style={{
              width: "50px",
              minWidth: "50px",
              maxWidth: "50px",
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default React.memo(StoryboardTimelineClip);
