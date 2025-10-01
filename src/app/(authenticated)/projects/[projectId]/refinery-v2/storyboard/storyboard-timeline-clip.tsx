import React, { useMemo, useRef } from "react";
import type { VideoSegment } from "@/types/scene";
import { useSpriteSheets } from "@/hooks/use-sprites";
import useContainerWidth from "@/hooks/use-container-width";
import KeyframeTile from "@/components/keyframe-tile";
import type { VideoItem } from "@/components/nle-editor/editor/items/video/video-item-type";

interface HighlightInfo {
  startTime: number;
  endTime: number;
  videoItem: VideoItem;
}

interface StoryboardTimelineClipProps {
  segment: VideoSegment;
  highlights?: HighlightInfo[];
}

function StoryboardTimelineClip({ segment, highlights = [] }: StoryboardTimelineClipProps) {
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
      className="w-full bg-neutral-900 rounded border border-neutral-700 overflow-hidden h-20 relative"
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
      
      {/* Highlight overlays */}
      {highlights.map((highlight, idx) => {
        const segmentStart = segment.start_time;
        const segmentEnd = segment.end_time;
        const segmentDuration = segmentEnd - segmentStart;
        
        // Calculate the position and width of the highlight within this segment
        const highlightStart = Math.max(highlight.startTime, segmentStart);
        const highlightEnd = Math.min(highlight.endTime, segmentEnd);
        
        // Only show highlight if it overlaps with this segment
        if (highlightStart >= highlightEnd) return null;
        
        const leftPercent = ((highlightStart - segmentStart) / segmentDuration) * 100;
        const widthPercent = ((highlightEnd - highlightStart) / segmentDuration) * 100;
        
        return (
          <div
            key={idx}
            className="absolute top-0 h-full bg-blue-500/30 border-l-2 border-r-2 border-blue-500 pointer-events-none"
            style={{
              left: `${leftPercent}%`,
              width: `${widthPercent}%`,
            }}
          />
        );
      })}
    </div>
  );
}

export default React.memo(StoryboardTimelineClip);
