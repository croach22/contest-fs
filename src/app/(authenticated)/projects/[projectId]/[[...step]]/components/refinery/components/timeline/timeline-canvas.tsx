"use client";

import type React from "react";

import { type FC, useRef } from "react";

import TimelineClip from "./timeline-clip";
import TimelineDrag from "@/components/icon/timeline-drag";
import { InsertMode, TimelineProps } from "./types";
import { useClipActions } from "./hooks/use-clip-actions";
import { TIMELINE_PADDING } from "./constants";
import { useDropIndicator } from "./hooks/use-drop-indicator";
import { useScrollSync } from "./hooks/use-scroll-sync";
import { useScrubbing } from "./hooks/use-scrubbing";

interface TimelineCanvasProps extends TimelineProps {
  effectivePixelsPerSecond: number;
}

const TimelineCanvas: FC<TimelineCanvasProps> = ({
  project,
  clips,
  setClips,
  assets,
  currentTime,
  duration,
  onSeek,
  playbackState,
  onClipSelection,
  setPlaybackState,
  scrubTime,
  setScrubTime,
  effectivePixelsPerSecond,
}) => {
  const timelineRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    moveClip,
    updateClipTimes,
    deleteClip,
    timelineSelectedClipId,
    handleClipClick,
    isDraggingClip,
    setIsDraggingClip,
  } = useClipActions(
    clips,
    setClips,
    setScrubTime,
    onSeek,
    project,
    onClipSelection,
    setPlaybackState,
  );

  const { startScrub } = useScrubbing(
    timelineRef,
    effectivePixelsPerSecond,
    duration,
    setPlaybackState,
    scrubTime,
    setScrubTime,
    onSeek,
    isDraggingClip,
  );

  const { calculateDropIndicatorWidth, dropRef, dropIndicator, isOver } =
    useDropIndicator(clips, setClips, effectivePixelsPerSecond, timelineRef);

  const { handleContainerScroll } = useScrollSync(
    containerRef,
    currentTime,
    effectivePixelsPerSecond,
    playbackState,
  );

  const handleTimelineClick = (e: React.MouseEvent) => {
    if (!timelineRef.current || !containerRef.current || isDraggingClip) return;

    const rect = timelineRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left - TIMELINE_PADDING;
    const time = clickX / effectivePixelsPerSecond;
    onSeek(Math.max(0, Math.min(duration, time)));
  };

  const totalDuration = Math.max(
    duration,
    clips.reduce((acc, clip) => Math.max(acc, clip.end_time), 0),
  );

  const timelineWidth =
    clips.length === 0
      ? "100%"
      : totalDuration * effectivePixelsPerSecond + TIMELINE_PADDING * 2 + "px";

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-x-auto overflow-y-hidden max-w-[calc(100vw-6rem)]"
      onScroll={handleContainerScroll}
    >
      <div
        ref={timelineRef}
        className="h-full relative"
        style={{ width: timelineWidth }}
        onClick={handleTimelineClick}
      >
        <div className="h-8 border-b border-neutral-700 flex items-end relative">
          {/* Time markers */}
          <div
            className="absolute inset-x-0 bottom-0 flex"
            style={{ paddingLeft: TIMELINE_PADDING }}
          >
            {Array.from({ length: Math.ceil(totalDuration) + 1 }).map(
              (_, i) => (
                <div
                  key={i}
                  className="flex flex-col items-start select-none"
                  style={{
                    width: `${effectivePixelsPerSecond}px`,
                    minWidth: `${effectivePixelsPerSecond}px`,
                  }}
                >
                  <div className="w-px h-3 bg-neutral-600" />
                  <div
                    className="text-[10px] text-neutral-400 mb-1"
                    style={{ transform: "translateX(-50%)" }}
                  >
                    {`${Math.floor(i / 60)}:${(i % 60).toString().padStart(2, "0")}`}
                  </div>
                </div>
              ),
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-2 bg-neutral-800 relative">
          <div
            className="absolute h-full bg-neutral-200"
            style={{
              left: TIMELINE_PADDING,
              width: `${currentTime * effectivePixelsPerSecond}px`,
            }}
          />
        </div>

        {/* Clips area */}
        <div
          ref={dropRef}
          className="flex-1 relative"
          style={{
            padding: TIMELINE_PADDING,
            paddingBottom: TIMELINE_PADDING,
          }}
        >
          {isOver && (
            <div className="absolute inset-0 bg-neutral-800/50 pointer-events-none" />
          )}
          {clips.length === 0 ? (
            <div className="flex flex-row gap-2 h-72 items-center">
              <div className="text-neutral-400 text-center w-full">
                Drag and drop clips from the library to create your video
              </div>

              {dropIndicator.show && (
                <div
                  className="absolute top-20 left-0 h-28 bg-green-500/20 border-l border-r border-green-500 pointer-events-none"
                  style={{
                    left: `${dropIndicator.position + TIMELINE_PADDING}px`,
                    width: `${calculateDropIndicatorWidth()}px`,
                  }}
                />
              )}
            </div>
          ) : (
            <>
              <div
                className="absolute top-[-44px] bottom-0 w-px bg-neutral-100/50 z-10 "
                style={{
                  left: `${currentTime * effectivePixelsPerSecond + TIMELINE_PADDING}px`,
                }}
              ></div>
              <div
                style={{
                  left: `${currentTime * effectivePixelsPerSecond + TIMELINE_PADDING}px`,
                }}
                className="absolute top-[-42px] z-20 cursor-ew-resize -translate-x-1/2 select-none"
                onMouseDown={startScrub}
              >
                <TimelineDrag />
              </div>
              {dropIndicator.show &&
                dropIndicator.mode === InsertMode.NORMAL && (
                  <div
                    className="absolute top-0 bottom-0 bg-green-500/20 border-l border-r border-green-500 pointer-events-none"
                    style={{
                      left: `${dropIndicator.position + TIMELINE_PADDING}px`,
                      width: `${calculateDropIndicatorWidth()}px`,
                    }}
                  />
                )}

              {dropIndicator.show &&
                dropIndicator.mode === InsertMode.NORMAL && (
                  <div
                    className="absolute top-0 bottom-0 w-2 bg-transparent pointer-events-none"
                    style={{
                      left: `${dropIndicator.position + TIMELINE_PADDING}px`,
                      borderLeft: "2px dashed gray",
                    }}
                  />
                )}

              <div className="flex flex-row gap-2">
                {clips.map((clip, index) => {
                  const clipWidthPx =
                    (clip.end_time - clip.start_time) *
                    effectivePixelsPerSecond;
                  const dynamicThreshold = clipWidthPx * 0.25; // 25% of clip width

                  const previousClipsDuration = clips
                    .slice(0, index)
                    .reduce((acc, c) => acc + (c.end_time - c.start_time), 0);

                  const clipStartPos =
                    previousClipsDuration * effectivePixelsPerSecond +
                    TIMELINE_PADDING;
                  const clipEndPos = clipStartPos + clipWidthPx;

                  const isNearLeft =
                    dropIndicator.show &&
                    dropIndicator.mode === InsertMode.NORMAL &&
                    Math.abs(dropIndicator.position - clipStartPos) <
                      dynamicThreshold;

                  const isNearRight =
                    dropIndicator.show &&
                    dropIndicator.mode === InsertMode.NORMAL &&
                    Math.abs(dropIndicator.position - clipEndPos) <
                      dynamicThreshold;

                  return (
                    <TimelineClip
                      key={clip.id}
                      clip={clip}
                      index={index}
                      title={`Chapter ${index + 1}`}
                      moveClip={moveClip}
                      updateClipTimes={updateClipTimes}
                      assets={assets}
                      pixelsPerSecond={effectivePixelsPerSecond}
                      isSelected={clip.id === timelineSelectedClipId}
                      onSelect={handleClipClick}
                      onDelete={deleteClip}
                      isHighlighted={
                        dropIndicator.show &&
                        dropIndicator.mode === InsertMode.REPLACE &&
                        dropIndicator.targetClipId === clip.id
                      }
                      isDropTargetLeft={isNearLeft && index > 0}
                      isDropTargetRight={isNearRight}
                      onMouseUpDrag={() => {
                        setTimeout(() => {
                          setIsDraggingClip(false);
                          setScrubTime(undefined);
                        }, 10);
                      }}
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default TimelineCanvas;
