"use client";

import React, { FC, useEffect, useMemo, useRef } from "react";
import TimelineClip from "./timeline-clip";
import TimelineDrag from "@/components/icon/timeline-drag";
import { InsertMode, TimelineProps } from "./types";
import {
  TIMELINE_PADDING,
  MIN_ZOOM,
  MAX_ZOOM,
  BASE_PX_PER_SECOND,
} from "./constants";
import { useClipActions } from "../../hooks/use-clip-actions";
import { useDropIndicator } from "../../hooks/use-drop-indicator";
import { useScrollSync } from "../../hooks/use-scroll-sync";
import { useScrubbing } from "../../hooks/use-scrubbing";
import { useZoomWithCentering } from "../../hooks/use-zoom-with-centering";
import { ProjectClip } from "@/types/project";
import { chooseNiceInterval, getSecondInterval } from "@/lib/project";
import { formatTimeSecond } from "@/lib/utils";
import {
  ClipSearchCardDragObject,
  DRAG_TYPE_CLIP_SEARCH_CARD,
} from "../../types/dnd-types";
import useContainerWidth from "@/hooks/use-container-width";

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

const MIN_PX_PER_TICK = 80; // new constant
interface TimelineCanvasProps extends TimelineProps {
  effectivePixelsPerSecond: number;
  zoom: number;
  setZoom: (v: number | ((prev: number) => number)) => void;
  pushHistory: (clips: ProjectClip[]) => void;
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
}) => {
  // refs & hooks
  const timelineRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const viewportWidth = useContainerWidth(containerRef);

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

  const {
    calculateDropIndicatorWidth,
    dropRef,
    dropIndicator,
    isOver,
    currentDragItem,
  } = useDropIndicator(clips, setClips, effectivePixelsPerSecond, timelineRef);

  const { handleContainerScroll } = useScrollSync(
    containerRef,
    currentTime,
    effectivePixelsPerSecond,
    playbackState,
  );

  // Handle zoom with playback bar centering
  useZoomWithCentering(
    containerRef,
    currentTime,
    duration,
    effectivePixelsPerSecond,
    zoom,
  );

  const dropPreview = useMemo(() => {
    if (!dropIndicator.show) return null;
    if (!currentDragItem) return null;
    if (currentDragItem.type !== DRAG_TYPE_CLIP_SEARCH_CARD) {
      return null;
    }

    const dragItem = currentDragItem as ClipSearchCardDragObject;
    const widthPx = calculateDropIndicatorWidth();
    const leftPx = dropIndicator.position + TIMELINE_PADDING;
    const topPx = 24; // matches content padding top
    const duration = Math.max(0, dragItem.endTime - dragItem.startTime);

    const timeRangeLabel = `${formatTimeSecond(dragItem.startTime)} – ${formatTimeSecond(dragItem.endTime)}`;
    const durationLabel = `${duration.toFixed(1)}s`;

    return (
      <div
        className="pointer-events-none absolute z-30 flex h-20 flex-col overflow-hidden rounded-md border border-cyan-400/70 bg-cyan-500/15 shadow-sm"
        style={{
          left: leftPx,
          top: topPx,
          width: Math.max(32, widthPx - 4),
        }}
      >
        <div className="flex items-center justify-between bg-cyan-400/20 px-2 py-1">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-cyan-50">
            Drop Preview
          </span>
          <span className="text-[10px] font-medium text-cyan-100">
            {durationLabel}
          </span>
        </div>
        <div className="flex flex-1 flex-col justify-center gap-1 px-2 text-[11px] text-cyan-50">
          <span className="font-medium">Clip</span>
          <span className="text-[10px] text-cyan-100/90">{timeRangeLabel}</span>
        </div>
      </div>
    );
  }, [
    calculateDropIndicatorWidth,
    currentDragItem,
    dropIndicator.position,
    dropIndicator.show,
  ]);

  // cmd/ctrl + scroll zoom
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

  // click‑to‑seek
  const handleTimelineClick = (e: React.MouseEvent) => {
    if (!timelineRef.current || isDraggingClip) return;

    const rect = timelineRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left - TIMELINE_PADDING;
    const time = clickX / effectivePixelsPerSecond;
    onSeek(Math.max(0, Math.min(duration, time)));
  };

  // Derived lengths

  // Provisional end time is the duration of the timeline, but if the user
  // is hovering near the tail, we extend it to include that position too.
  // This is used to ensure the timeline ruler always fills the visible window.
  const provisionalEndTime = React.useMemo(() => {
    // Real media in the timeline
    let t = duration;

    // If the user is hovering near / beyond the tail,
    // make sure we include that position too
    if (
      dropIndicator.show &&
      dropIndicator.mode === InsertMode.NORMAL &&
      dropIndicator.position > TIMELINE_PADDING
    ) {
      t = Math.max(
        t,
        (dropIndicator.position - TIMELINE_PADDING) / effectivePixelsPerSecond,
      );
    }
    return t;
  }, [duration, dropIndicator, effectivePixelsPerSecond]);

  // Ensure the ruler always fills the visible window
  const minSecsOnScreen =
    viewportWidth && effectivePixelsPerSecond
      ? (viewportWidth - TIMELINE_PADDING) / effectivePixelsPerSecond
      : 0;

  const renderDuration = Math.max(provisionalEndTime, minSecsOnScreen - 1); // -1 because the last second is always partial

  // Width in pixels for the scroll-canvas
  const timelineWidthPx =
    duration > 0
      ? renderDuration * effectivePixelsPerSecond + TIMELINE_PADDING
      : viewportWidth;

  // Choose a nice seconds tick interval
  const secondInterval = React.useMemo(() => {
    const raw = BASE_PX_PER_SECOND / effectivePixelsPerSecond;
    const snapped =
      zoom === 25 || zoom === 50
        ? chooseNiceInterval(raw)
        : getSecondInterval(zoom);

    // fallback to a minimum if the zoom is too high
    return Math.max(snapped, MIN_PX_PER_TICK / effectivePixelsPerSecond);
  }, [zoom, effectivePixelsPerSecond]);

  // JSX
  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-x-auto overflow-y-hidden max-w-full custom-scroll"
      onScroll={handleContainerScroll}
    >
      <div
        ref={timelineRef}
        className="h-full relative"
        style={{ width: timelineWidthPx }}
        onClick={handleTimelineClick}
      >
        {/* Time markers */}
        <div className="border-neutral-700 flex items-start relative pt-1 select-none">
          <div className="relative">
            {/* Major second marks */}
            <div
              className="flex items-end"
              style={{ paddingLeft: TIMELINE_PADDING }}
            >
              {Array.from({
                length: Math.ceil(renderDuration / secondInterval) + 1,
              }).map((_, i) => {
                const t = i * secondInterval; // absolute time in seconds
                const fullSecs = Math.floor(t); // integer part (for mm:ss label)

                return (
                  <div
                    key={i}
                    className="relative flex gap-1 items-end"
                    style={{
                      width: `${effectivePixelsPerSecond * secondInterval}px`,
                      minWidth: `${effectivePixelsPerSecond * secondInterval}px`,
                    }}
                  >
                    {/* vertical line (CapCut style) */}
                    <div className="w-px h-5 bg-neutral-400" />

                    {/* second label */}
                    {(() => {
                      const minutes = Math.floor(fullSecs / 60)
                        .toString()
                        .padStart(2, "0");
                      const seconds = (fullSecs % 60)
                        .toString()
                        .padStart(2, "0");
                      const millis = Math.round((t - fullSecs) * 1000);
                      if (millis < 900 && millis > 100) {
                        return (
                          <span className="text-[10px] leading-3 text-neutral-400 mb-px">
                            {`${minutes}:${seconds}.${millis.toString().padStart(3, "0")}`}
                          </span>
                        );
                      }
                      return (
                        <div className="text-xs leading-3 text-neutral-100 mb-px">
                          {`${minutes}:${seconds}`}
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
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

          {dropPreview}

          {/* Empty state */}
          {clips.length === 0 ? (
            <div className="flex h-28 flex-row items-center gap-2">
              <div className="w-full text-center text-neutral-400">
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
                className="absolute -top-[2px] z-20 -translate-x-1/2 cursor-ew-resize select-none"
                style={{
                  left: `${currentTime * effectivePixelsPerSecond + TIMELINE_PADDING}px`,
                }}
                onMouseDown={startScrub}
              >
                <TimelineDrag />
              </div>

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
                  const clipJsx = (
                    <TimelineClip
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
                      isReplacing={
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
                  if (dropIndicator.show && (isNearLeft || isNearRight)) {
                    const dropJsx = dropIndicator.show &&
                      dropIndicator.mode === InsertMode.NORMAL && (
                        <div
                          className="border-2 border-dashed h-20 rounded-md
                                border-cyan-400 bg-cyan-400/10 pointer-events-none"
                          style={{
                            width: calculateDropIndicatorWidth(),
                          }}
                        />
                      );
                    return (
                      <React.Fragment key={clip.id}>
                        {clipJsx}
                        {isNearRight && dropJsx}
                      </React.Fragment>
                    );
                  }
                  return clipJsx;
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
