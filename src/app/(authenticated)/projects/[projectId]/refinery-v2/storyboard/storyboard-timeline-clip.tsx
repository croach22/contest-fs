import React, { useMemo, useRef, useCallback, useState } from "react";
import type { VideoSegment } from "@/types/scene";
import { useSpriteSheets } from "@/hooks/use-sprites";
import useContainerWidth from "@/hooks/use-container-width";
import KeyframeTile from "@/components/keyframe-tile";
import { usePlayerScrubContext } from "@/components/nle-editor/editor/context/player-scrub-context";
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

  const { seekToTime, loadSegmentVideo, updateSegmentTime, closeVideoOverlay, isAvailable } = usePlayerScrubContext();
  const [isHovering, setIsHovering] = useState(false);
  const [hoverPosition, setHoverPosition] = useState(0); // 0-1 percentage

  const onPointerEnter = useCallback(() => {
    console.log("onPointerEnter");
    setIsHovering(true);
  }, []);

  const onPointerLeave = useCallback(() => {
    console.log("onPointerLeave");
    setIsHovering(false);
    setHoverPosition(0);
    closeVideoOverlay();
  }, [closeVideoOverlay]);

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!ref.current) return;

      console.log("onPointerMove");
      
      const rect = ref.current.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      setHoverPosition(pct);
      
      if (isAvailable) {
        // Load this segment's trickplay sprites in overlay
        const trickplayUrl = segment.photos?.variants?.hls?.trickplay?.video_url;
        if (trickplayUrl) {
          const segmentTime = pct * clipDuration; // Time within the segment (0 to clipDuration)
          const absoluteTime = segment.start_time + segmentTime; // Absolute time in the source video
          
          // If this is the first hover, load the overlay
          if (!isHovering) {
            loadSegmentVideo(trickplayUrl, segment.start_time, segment.end_time, absoluteTime);
          } else {
            // If already loaded, just update the time
            updateSegmentTime(absoluteTime);
          }
        }
      }
    },
    [segment.start_time, segment.end_time, segment.photos?.variants, clipDuration, loadSegmentVideo, updateSegmentTime, isHovering, isAvailable]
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
      className="w-full bg-neutral-900 rounded border border-neutral-700 overflow-hidden h-20 relative cursor-pointer"
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onPointerMove={onPointerMove}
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
      
      {/* Storyboard scrub indicator */}
      {isHovering && (
        <div
          className="absolute top-0 bottom-0 w-0.5 bg-sky-400 pointer-events-none z-20"
          style={{
            left: `${hoverPosition * 100}%`,
          }}
        />
      )}
    </div>
  );
}

export default React.memo(StoryboardTimelineClip);
