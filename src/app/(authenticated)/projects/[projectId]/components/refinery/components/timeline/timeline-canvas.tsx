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
  zoom: number;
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
  zoom,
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
      className="flex-1 overflow-x-auto overflow-y-hidden max-w-[calc(100vw-1rem)] custom-scroll"
      onScroll={handleContainerScroll}
    >
      <div
        ref={timelineRef}
        className="h-full relative"
        style={{ width: timelineWidth }}
        onClick={handleTimelineClick}
      >
        <div className="border-neutral-700 flex items-start relative pt-4">
          {/* Time markers */}
          <div className="relative">
            <div
              className="flex items-end"
              style={{ paddingLeft: TIMELINE_PADDING }}
            >
              {Array.from({
                length: totalDuration + 1,
              }).map((_, i) => {
                const label = `${Math.floor(i / 60)}:${(Math.floor(i) % 60)
                  .toString()
                  .padStart(2, "0")}`;

                return (
                  <div
                    key={i}
                    className="relative flex flex-col items-start"
                    style={{
                      width: `${effectivePixelsPerSecond}px`,
                      minWidth: `${effectivePixelsPerSecond}px`,
                    }}
                  >
                    <div className="text-[10px] leading-3 text-neutral-100 z-0">
                      {label}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Dots between major marks */}
            {Array.from({ length: Math.ceil(totalDuration) }).flatMap(
              (_, i) => (
                <div
                  key={`${i}-dot-container`}
                  className="absolute top-[50%] flex justify-around"
                  style={{
                    paddingLeft: 16,
                    width: `${effectivePixelsPerSecond}px`,
                    minWidth: `${effectivePixelsPerSecond}px`,
                    left: `${i * effectivePixelsPerSecond + TIMELINE_PADDING}px`,
                  }}
                >
                  {Array.from({ length: Math.ceil(zoom / 100) }).map(
                    (__, j) => (
                      <div
                        key={`${i}-${j}-dot`}
                        className=" w-0.5 h-0.5 rounded-full bg-neutral-400"
                      />
                    ),
                  )}
                </div>
              ),
            )}
          </div>
        </div>

        {/* Clips area */}
        <div
          ref={dropRef}
          className="flex-1 relative"
          style={{
            paddingTop: "24px",
            paddingBottom: `${TIMELINE_PADDING}px`,
            paddingLeft: `${TIMELINE_PADDING}px`,
            paddingRight: `${TIMELINE_PADDING}px`,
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
                className="absolute top-0 bottom-0 w-px bg-red-300 z-10 "
                style={{
                  left: `${currentTime * effectivePixelsPerSecond + TIMELINE_PADDING}px`,
                }}
              ></div>
              <div
                style={{
                  left: `${currentTime * effectivePixelsPerSecond + TIMELINE_PADDING}px`,
                }}
                className="absolute -top-[2px] z-20 cursor-ew-resize -translate-x-1/2 select-none"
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

              <div className="flex flex-row gap-1">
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
                      zoom={zoom}
                      key={clip.id}
                      clip={clip}
                      index={index}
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
