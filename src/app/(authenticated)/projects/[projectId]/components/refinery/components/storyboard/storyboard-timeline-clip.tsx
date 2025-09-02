import React, { useMemo, useRef, useEffect, useState } from "react";
import type { VideoSegment } from "@/types/scene";
import { useSpriteSheets } from "@/hooks/use-sprites";
import KeyframeTile from "@/components/keyframe-tile";

interface StoryboardTimelineClipProps {
  segment: VideoSegment;
}

export default function StoryboardTimelineClip({
  segment,
}: StoryboardTimelineClipProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const clipDuration = segment.end_time - segment.start_time;
  const { data: sheets } = useSpriteSheets(
    segment.photos?.variants?.hls?.trickplay?.video_url,
  );

  // Measure container width to calculate pixels per second
  useEffect(() => {
    const updateWidth = () => {
      if (ref.current) {
        setContainerWidth(ref.current.clientWidth);
      }
    };

    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  // Calculate frame count based on available container width
  // We want each keyframe to be approximately 50px, but adjust to fit the container
  const frameCount = useMemo(() => {
    if (containerWidth === 0 || clipDuration <= 0) return 1;
    // Calculate how many 50px frames can fit in the container
    const maxFrames = Math.floor(containerWidth / 50);
    // Ensure we have at least 1 frame, but don't exceed what fits in the container
    return Math.max(1, Math.min(maxFrames, Math.ceil(clipDuration / 2)));
  }, [containerWidth, clipDuration]);

  // Calculate the actual width each frame should take to fill the container
  const frameWidth = useMemo(() => {
    if (containerWidth === 0 || frameCount === 0) return 50;
    return containerWidth / frameCount;
  }, [containerWidth, frameCount]);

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
              width: `${frameWidth}px`,
              minWidth: `${frameWidth}px`,
              maxWidth: `${frameWidth}px`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
