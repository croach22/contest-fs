"use client";

import React, { FC, useEffect, useRef } from "react";
import TimelineClip from "./timeline-clip";
import TimelineDrag from "@/components/icon/timeline-drag";
import { InsertMode, TimelineProps } from "./types";
import { TIMELINE_PADDING, MIN_ZOOM, MAX_ZOOM } from "./constants";
import { useClipActions } from "../../hooks/use-clip-actions";
import { useDropIndicator } from "../../hooks/use-drop-indicator";
import { useScrollSync } from "../../hooks/use-scroll-sync";
import { useScrubbing } from "../../hooks/use-scrubbing";
import { ProjectClip } from "@/types/project";

// Helper constants & functions
const DEFAULT_FPS = 30; // fallback when we cannot detect FPS from the project

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/**
 * Calculate the number of frame‑ticks to show within each second depending on
 * the current zoom. We try to mimic CapCut‑style behaviour: when fully zoomed
 * in we show every 2 frames (so eight ticks per second @ 30 fps). As the user
 * zooms out we gradually hide intermediate ticks until we only show whole
 * seconds, and eventually whole minutes if extremely zoomed out.
 */
const getSubSecondResolution = (
  zoom: number,
  fps: number = DEFAULT_FPS,
): number => {
  if (zoom >= 400) return fps / 4; // every 2 frames (8 ticks)
  if (zoom >= 300) return fps / 2; // every 1 frame (30 ticks) would be noisy – stick to 15 ticks
  if (zoom >= 200) return fps; // show each second w/ frame label
  return 0; // seconds only
};

interface TimelineCanvasProps extends TimelineProps {
  effectivePixelsPerSecond: number;
  zoom: number;
  setZoom: (v: number | ((prev: number) => number)) => void;
  pushHistory: (clips: ProjectClip[]) => void;
  fps?: number;
  onSplit: () => void;
}

export const TimelineCanvas: FC<TimelineCanvasProps> = ({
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
  setZoom,
  pushHistory,
  fps = DEFAULT_FPS,
}) => {
  /* ------------------------ refs & hooks --------------------------- */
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
    (c) => {
      pushHistory(clips);
      setClips(c);
    },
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

  /* ----------------------- cmd/ctrl + scroll zoom ------------------ */
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.metaKey || e.ctrlKey) {
        e.preventDefault();
        const delta = e.deltaY > 0 ? -25 : 25; // natural‑scroll: up→zoom‑in
        setZoom((prev) => clamp(prev + delta, MIN_ZOOM, MAX_ZOOM));
      }
    };

    el.addEventListener("wheel", handleWheel, { passive: false });
    return () => el.removeEventListener("wheel", handleWheel);
  }, [setZoom]);

  /* ----------------------- click‑to‑seek --------------------------- */
  const handleTimelineClick = (e: React.MouseEvent) => {
    if (!timelineRef.current || isDraggingClip) return;

    const rect = timelineRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left - TIMELINE_PADDING;
    const time = clickX / effectivePixelsPerSecond;
    onSeek(Math.max(0, Math.min(duration, time)));
  };

  /* ----------------------- derived numbers ------------------------ */
  const timelineWidth =
    clips.length === 0
      ? "100%"
      : `${duration * effectivePixelsPerSecond + TIMELINE_PADDING}px`;

  const ticksPerSecond = getSubSecondResolution(zoom, fps);

  /* ----------------------- JSX ------------------------------------ */
  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-x-auto overflow-y-hidden max-w-full custom-scroll"
      onScroll={handleContainerScroll}
    >
      <div
        ref={timelineRef}
        className="h-full relative"
        style={{ width: timelineWidth }}
        onClick={handleTimelineClick}
      >
        {/* Time markers */}
        <div className="border-neutral-700 flex items-start relative pt-4 select-none">
          <div className="relative">
            {/* Major second marks */}
            <div
              className="flex items-end"
              style={{ paddingLeft: TIMELINE_PADDING }}
            >
              {Array.from({ length: Math.ceil(duration) + 1 }).map((_, i) => {
                const label = `${Math.floor(i / 60)}:${(i % 60).toString().padStart(2, "0")}`;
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

            {/* Sub‑second ticks */}
            {ticksPerSecond > 0 &&
              Array.from({ length: Math.ceil(duration) }).flatMap((_, i) => (
                <div
                  key={`tick-container-${i}`}
                  className="absolute top-[50%] flex justify-around"
                  style={{
                    paddingLeft: 16,
                    width: `${effectivePixelsPerSecond}px`,
                    minWidth: `${effectivePixelsPerSecond}px`,
                    left: `${i * effectivePixelsPerSecond + TIMELINE_PADDING}px`,
                  }}
                >
                  {Array.from({ length: ticksPerSecond }).map((__, j) => (
                    <div
                      key={`tick-${i}-${j}`}
                      className="w-0.5 h-0.5 rounded-full bg-neutral-400"
                    />
                  ))}
                </div>
              ))}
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

          {/* Empty state */}
          {clips.length === 0 ? (
            <div className="flex flex-row gap-2 h-28 items-center">
              <div className="text-neutral-400 text-center w-full">
                Prompt your assistant with some details on your rough cut and
                you&apos;ll see a timeline populate here!
              </div>
            </div>
          ) : (
            <>
              {/* Play‑head */}
              <div
                className="absolute top-0 bottom-0 w-px bg-red-300 z-10"
                style={{
                  left: `${currentTime * effectivePixelsPerSecond + TIMELINE_PADDING}px`,
                }}
              />
              <div
                className="absolute -top-[2px] z-20 cursor-ew-resize -translate-x-1/2 select-none"
                style={{
                  left: `${currentTime * effectivePixelsPerSecond + TIMELINE_PADDING}px`,
                }}
                onMouseDown={startScrub}
              >
                <TimelineDrag />
              </div>

              {/* Drop indicator when inserting */}
              {dropIndicator.show &&
                dropIndicator.mode === InsertMode.NORMAL && (
                  <>
                    <div
                      className="absolute top-0 bottom-0 bg-green-500/20 border-l border-r border-green-500 pointer-events-none"
                      style={{
                        left: `${dropIndicator.position + TIMELINE_PADDING}px`,
                        width: `${calculateDropIndicatorWidth()}px`,
                      }}
                    />
                    <div
                      className="absolute top-0 bottom-0 w-2 bg-transparent pointer-events-none"
                      style={{
                        left: `${dropIndicator.position + TIMELINE_PADDING}px`,
                        borderLeft: "2px dashed gray",
                      }}
                    />
                  </>
                )}

              {/* Render clips */}
              <div className="flex flex-row gap-1">
                {clips.map((clip, index) => {
                  const clipWidthPx =
                    (clip.end_time - clip.start_time) *
                    effectivePixelsPerSecond;
                  const dynamicThreshold = clipWidthPx * 0.25;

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
