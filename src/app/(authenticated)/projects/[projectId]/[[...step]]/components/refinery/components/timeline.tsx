"use client";

import type React from "react";

import { type FC, useCallback, useRef, useState, useEffect } from "react";
import { useDrop } from "react-dnd";
import type { Asset } from "@/types/asset";
import {
  ClipSearchCardDragObject,
  DRAG_TYPE_CLIP_SEARCH_CARD,
  DRAG_TYPE_LIBRARY_ITEM,
  DRAG_TYPE_TIMELINE_CLIP,
  LibraryItemDragObject,
  TimelineDragObject,
} from "../types/dnd-types";
import TimelineClip from "./timeline-clip";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ZoomIn, ZoomOut } from "lucide-react";
import { Project, ProjectClip } from "@/types/project";
import projectsService from "@/services/projects.service";

export const MIN_ZOOM = 25;
export const MAX_ZOOM = 400;
export const BASE_PX_PER_SECOND = 50;
export const TIMELINE_PADDING = 16;

enum InsertMode {
  NORMAL = "normal",
  REPLACE = "replace",
  NONE = "none",
}

interface TimelineProps {
  project: Project;
  clips: ProjectClip[];
  setClips: (newClips: ProjectClip[]) => void;
  assets: Asset[];
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  playbackState: boolean;
  onClipSelection: (clip: ProjectClip | null) => void;
  setPlaybackState: (playbackState: boolean) => void;
}

const Timeline: FC<TimelineProps> = ({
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
}) => {
  const [zoom, setZoom] = useState(100);
  const [timelineSelectedClipId, setTimelineSelectedClipId] = useState<
    number | null
  >(null);
  const [isScrubbing, setIsScrubbing] = useState(false);

  const timelineRulerRef = useRef<HTMLDivElement>(null);
  const clipsAreaRef = useRef<HTMLDivElement>(null);
  const effectivePixelsPerSecond = (BASE_PX_PER_SECOND * zoom) / 100;

  const moveClip = useCallback(
    (dragIndex: number, hoverIndex: number) => {
      const updated = [...clips];
      const [removed] = updated.splice(dragIndex, 1);
      updated.splice(hoverIndex, 0, removed);
      const reordered = updated.map((clip, index) => ({
        ...clip,
        position: index,
      }));
      setClips(reordered);
    },
    [clips, setClips],
  );

  const updateClipTimes = useCallback(
    (clipId: number, newStart: number, newEnd: number) => {
      const updated = clips.map((c) =>
        c.id === clipId ? { ...c, start_time: newStart, end_time: newEnd } : c,
      );
      setClips(updated);
    },
    [clips, setClips],
  );

  const deleteClip = useCallback(
    async (clipId: number) => {
      const clipIndex = clips.findIndex((c) => c.id === clipId);
      const updatedClips = clips.filter((c) => c.id !== clipId);
      // Reindex positions after deletion
      const reindexed = updatedClips.map((clip, index) => ({
        ...clip,
        position: index,
      }));
      await projectsService.deleteProjectClips(project.id, [clipId]);
      setClips(reindexed);

      // Select the next clip if available, otherwise null
      if (timelineSelectedClipId === clipId) {
        if (updatedClips.length > 0) {
          if (clipIndex < updatedClips.length) {
            const nextClip = reindexed[clipIndex];
            setTimelineSelectedClipId(nextClip.id);
            onClipSelection(nextClip);
          } else {
            setTimelineSelectedClipId(null);
            onClipSelection(null);
            onSeek(0);
          }
        } else {
          setTimelineSelectedClipId(null);
          onClipSelection(null);
          onSeek(0);
        }
      }
    },
    [project, clips, setClips, timelineSelectedClipId, onClipSelection, onSeek],
  );

  const handleClipClick = (clip: ProjectClip) => {
    setTimelineSelectedClipId(clip.id);
    setPlaybackState(false);
    onClipSelection(clip);
  };

  const handleTimelineClick = (e: React.MouseEvent) => {
    if (!timelineRef.current || !containerRef.current) return;

    const rect = timelineRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left - TIMELINE_PADDING;
    const time = clickX / effectivePixelsPerSecond;
    onSeek(Math.max(0, Math.min(duration, time)));
  };

  const timelineRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  const [dropIndicator, setDropIndicator] = useState<{
    show: boolean;
    position: number;
    mode: InsertMode;
    targetClipId?: number;
  }>({
    show: false,
    position: 0,
    mode: InsertMode.NONE,
  });

  const [currentDragItem, setCurrentDragItem] = useState<{
    item: TimelineDragObject | null;
    itemType: string | null;
  }>({ item: null, itemType: null });

  // Calculate insertion position
  const calculateInsertPosition = useCallback(
    (clientX: number) => {
      if (!timelineRef.current) {
        return { show: false, position: 0, mode: InsertMode.NONE };
      }

      const timelineRect = timelineRef.current.getBoundingClientRect();
      const relativeX = clientX - timelineRect.left;

      const adjustedX = Math.max(0, relativeX - TIMELINE_PADDING);

      let insertPositionPx = adjustedX;
      let insertMode: InsertMode = InsertMode.NORMAL;
      let targetClipId: number | undefined;
      const showIndicator = true;

      if (clips.length > 0) {
        for (let i = 0; i < clips.length; i++) {
          const clip = clips[i];
          const clipDur = clip.end_time - clip.start_time;

          const clipStartPx =
            clips
              .slice(0, i)
              .reduce((acc, c) => acc + (c.end_time - c.start_time), 0) *
            effectivePixelsPerSecond;
          const clipEndPx = clipStartPx + clipDur * effectivePixelsPerSecond;

          if (adjustedX >= clipStartPx && adjustedX <= clipEndPx) {
            insertMode = InsertMode.REPLACE;
            targetClipId = clip.id;
            insertPositionPx = clipStartPx;
            break;
          }
        }
      }

      return {
        show: showIndicator,
        position: insertPositionPx,
        mode: insertMode,
        targetClipId,
      };
    },
    [clips, effectivePixelsPerSecond],
  );

  // Calculate drop indicator
  const calculateDropIndicatorWidth = () => {
    if (!currentDragItem.item || !currentDragItem.itemType)
      return 5 * effectivePixelsPerSecond;

    if (currentDragItem.itemType === DRAG_TYPE_LIBRARY_ITEM) {
      const libraryItem = currentDragItem.item as LibraryItemDragObject;
      const durationSec = libraryItem.durationSec || 5;
      return Math.min(durationSec, 10) * effectivePixelsPerSecond;
    }

    if (currentDragItem.itemType === DRAG_TYPE_CLIP_SEARCH_CARD) {
      const searchClip = currentDragItem.item as ClipSearchCardDragObject;
      const startTime = searchClip.startTime || 0;
      const endTime = searchClip.endTime || 5;
      const clipDuration = endTime - startTime;
      return clipDuration * effectivePixelsPerSecond;
    }

    return 5 * effectivePixelsPerSecond;
  };

  const [{ isOver }, drop] = useDrop({
    accept: [
      DRAG_TYPE_LIBRARY_ITEM,
      DRAG_TYPE_CLIP_SEARCH_CARD,
      DRAG_TYPE_TIMELINE_CLIP,
    ],
    hover: (item: TimelineDragObject, monitor) => {
      setCurrentDragItem({
        item,
        itemType: monitor.getItemType() as string,
      });

      const clientOffset = monitor.getClientOffset();
      if (!clientOffset) return;

      const insertInfo = calculateInsertPosition(clientOffset.x);
      setDropIndicator(insertInfo);
    },
    drop: (item: TimelineDragObject, monitor) => {
      if (!monitor.didDrop()) {
        const itemType = monitor.getItemType() as string;
        const clientOffset = monitor.getClientOffset();

        if (!clientOffset) return;

        const { position, mode, targetClipId } = calculateInsertPosition(
          clientOffset.x,
        );
        let insertTime = position / effectivePixelsPerSecond;

        if (mode === InsertMode.REPLACE && targetClipId !== undefined) {
          const targetIndex = clips.findIndex(
            (clip) => clip.id === targetClipId,
          );
          if (targetIndex !== -1) {
            switch (itemType) {
              case DRAG_TYPE_LIBRARY_ITEM: {
                const libraryItem = item as LibraryItemDragObject;
                const defaultDuration = Math.min(
                  libraryItem.durationSec || 10,
                  10,
                );
                const newClip: ProjectClip = {
                  id: clips[targetIndex].id,
                  asset_id: libraryItem.assetId,
                  start_time: clips[targetIndex].start_time,
                  end_time: clips[targetIndex].start_time + defaultDuration,
                  position: clips[targetIndex].position,
                };
                const updatedClips = [...clips];
                updatedClips[targetIndex] = newClip;
                setClips(updatedClips);
                resetIndicator();
                return;
              }
              case DRAG_TYPE_CLIP_SEARCH_CARD: {
                const searchClip = item as ClipSearchCardDragObject;
                const newClip: ProjectClip = {
                  id: clips[targetIndex].id,
                  asset_id: searchClip.assetId,
                  start_time: searchClip.startTime,
                  end_time: searchClip.endTime,
                  position: clips[targetIndex].position,
                  overview: searchClip.overview,
                };
                const updatedClips = [...clips];
                updatedClips[targetIndex] = newClip;
                setClips(updatedClips);
                resetIndicator();
                return;
              }
            }
          }
          return;
        }

        if (mode === InsertMode.NORMAL) {
          let insertIndex = 0;

          if (clips.length === 0) {
            insertTime = 0;
          } else {
            let accumulatedTime = 0;
            for (let i = 0; i < clips.length; i++) {
              const clipDuration = clips[i].end_time - clips[i].start_time;
              if (accumulatedTime + clipDuration > insertTime) {
                insertIndex = i;
                break;
              }
              accumulatedTime += clipDuration;
              insertIndex = i + 1;
            }
          }

          const newClipId =
            clips.length > 0 ? Math.min(...clips.map((c) => c.id)) - 1 : -1;

          switch (itemType) {
            case DRAG_TYPE_LIBRARY_ITEM: {
              const libraryItem = item as LibraryItemDragObject;
              const defaultDuration = Math.min(
                libraryItem.durationSec || 10,
                10,
              );

              const newClip: ProjectClip = {
                id: newClipId,
                asset_id: libraryItem.assetId,
                start_time: insertTime,
                end_time: insertTime + defaultDuration,
                position: insertIndex,
              };

              const updated = [...clips];
              updated.splice(insertIndex, 0, newClip);
              setClips(updated.map((c, idx) => ({ ...c, position: idx })));

              break;
            }

            case DRAG_TYPE_CLIP_SEARCH_CARD: {
              const searchClip = item as ClipSearchCardDragObject;

              const duration =
                clips.length === 0
                  ? searchClip.endTime - (searchClip.startTime || 0)
                  : searchClip.endTime - insertTime;

              const newClip: ProjectClip = {
                id: newClipId,
                asset_id: searchClip.assetId,
                start_time: insertTime,
                end_time: insertTime + duration,
                position: insertIndex,
                overview: searchClip.overview,
              };

              const updated = [...clips];
              updated.splice(insertIndex, 0, newClip);
              setClips(updated.map((c, idx) => ({ ...c, position: idx })));

              break;
            }
          }
        }
      }

      resetIndicator();
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });
  drop(dropRef);

  const totalDuration = Math.max(
    duration,
    clips.reduce((acc, clip) => Math.max(acc, clip.end_time), 0),
  );

  const timelineWidth =
    clips.length === 0
      ? "100%"
      : totalDuration * effectivePixelsPerSecond + TIMELINE_PADDING * 2 + "px";

  const [isManualScrolling, setIsManualScrolling] = useState(false);
  const manualScrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleContainerScroll = useCallback(() => {
    setIsManualScrolling(true);

    if (manualScrollTimeoutRef.current) {
      clearTimeout(manualScrollTimeoutRef.current);
    }

    manualScrollTimeoutRef.current = setTimeout(() => {
      setIsManualScrolling(false);
    }, 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (manualScrollTimeoutRef.current) {
        clearTimeout(manualScrollTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (
      isManualScrolling ||
      !containerRef.current ||
      !timelineRef.current ||
      !playbackState
    )
      return;

    const container = containerRef.current;

    const currentPixelPosition =
      currentTime * effectivePixelsPerSecond + TIMELINE_PADDING;
    const containerWidth = container.clientWidth;
    const scrollPosition = currentPixelPosition - containerWidth / 2;

    if (
      currentPixelPosition > container.scrollLeft + containerWidth * 0.7 ||
      currentPixelPosition < container.scrollLeft + containerWidth * 0.3
    ) {
      container.scrollLeft = Math.max(0, scrollPosition);
    }
  }, [currentTime, effectivePixelsPerSecond, playbackState, isManualScrolling]);

  // Handle keyboard events for deletion
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Delete or Backspace key
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        timelineSelectedClipId !== null
      ) {
        // Prevent deletion when typing in input fields
        if (
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        ) {
          return;
        }
        deleteClip(timelineSelectedClipId);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [timelineSelectedClipId, deleteClip]);

  useEffect(() => {
    if (!isOver && dropIndicator.show) {
      setDropIndicator({
        show: false,
        position: 0,
        mode: InsertMode.NONE,
        targetClipId: undefined,
      });
    }
  }, [isOver, dropIndicator.show]);

  const resetIndicator = () => {
    setDropIndicator({
      show: false,
      position: 0,
      mode: InsertMode.NONE,
      targetClipId: undefined,
    });
    setCurrentDragItem({ item: null, itemType: null });
  };

  // Helpers
  const getTimeFromClientX = (clientX: number) => {
    if (!timelineRef.current) return 0;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = clientX - rect.left - TIMELINE_PADDING;
    const t = x / effectivePixelsPerSecond;
    return Math.max(0, Math.min(duration, t));
  };

  // Scrubbing handlers
  const startScrub = (e: React.MouseEvent) => {
    e.stopPropagation();
    const time = getTimeFromClientX(e.clientX);
    setPlaybackState(false);
    onSeek(time);
    setIsScrubbing(true);
  };

  useEffect(() => {
    if (!isScrubbing) return;
    const onMouseMove = (e: MouseEvent) => {
      const time = getTimeFromClientX(e.clientX);
      onSeek(time);
    };
    const onMouseUp = (e: MouseEvent) => {
      const time = getTimeFromClientX(e.clientX);
      onSeek(time);
      setIsScrubbing(false);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
    return () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };
  }, [isScrubbing, effectivePixelsPerSecond, onSeek, duration]);

  return (
    <div className="h-full flex flex-col bg-neutral-900">
      {/* Toolbar */}
      <div className="h-10 border-b border-neutral-700 flex items-center px-4">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setZoom(Math.max(MIN_ZOOM, zoom - 25))}
            disabled={zoom <= MIN_ZOOM}
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Slider
            value={[zoom]}
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={25}
            className="w-32"
            onValueChange={([value]) => setZoom(value)}
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setZoom(Math.min(MAX_ZOOM, zoom + 25))}
            disabled={zoom >= MAX_ZOOM}
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <div className="text-xs text-neutral-400 w-12">{zoom}%</div>
        </div>
      </div>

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
          <div
            ref={timelineRulerRef}
            className="h-8 border-b border-neutral-700 flex items-end relative"
          >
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
                  <svg
                    className=" w-2 h-4 rounded-full z-20  "
                    width="12"
                    height="18"
                    viewBox="0 0 12 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <mask id="path-1-inside-1_1578_341598" fill="white">
                      <path d="M0 3C0 1.34314 1.34315 0 3 0H9C10.6569 0 12 1.34315 12 3V11.8287C12 12.7494 11.5772 13.6191 10.8531 14.1879L6 18L1.14686 14.1879C0.422795 13.6191 0 12.7494 0 11.8287V3Z"></path>
                    </mask>
                    <path
                      d="M0 3C0 1.34314 1.34315 0 3 0H9C10.6569 0 12 1.34315 12 3V11.8287C12 12.7494 11.5772 13.6191 10.8531 14.1879L6 18L1.14686 14.1879C0.422795 13.6191 0 12.7494 0 11.8287V3Z"
                      fill="white"
                    ></path>
                    <path
                      d="M6 18L4.76457 19.5728L6 20.5432L7.23543 19.5728L6 18ZM1.14686 14.1879L-0.0885728 15.7607L1.14686 14.1879ZM10.8531 14.1879L12.0886 15.7607L10.8531 14.1879ZM3 2H9V-2H3V2ZM10 3V11.8287H14V3H10ZM2 11.8287V3H-2V11.8287H2ZM9.61771 12.6151L4.76457 16.4272L7.23543 19.5728L12.0886 15.7607L9.61771 12.6151ZM7.23543 16.4272L2.38228 12.6151L-0.0885728 15.7607L4.76457 19.5728L7.23543 16.4272ZM-2 11.8287C-2 13.3632 -1.29534 14.8128 -0.0885728 15.7607L2.38228 12.6151C2.14093 12.4255 2 12.1356 2 11.8287H-2ZM10 11.8287C10 12.1356 9.85907 12.4255 9.61771 12.6151L12.0886 15.7607C13.2953 14.8128 14 13.3632 14 11.8287H10ZM9 2C9.55228 2 10 2.44772 10 3H14C14 0.238577 11.7614 -2 9 -2V2ZM3 -2C0.238579 -2 -2 0.23857 -2 3H2C2 2.44771 2.44771 2 3 2V-2Z"
                      fill="white"
                      mask="url(#path-1-inside-1_1578_341598)"
                    ></path>
                  </svg>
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

                <div className="flex flex-row gap-2" ref={clipsAreaRef}>
                  {clips.map((clip, index) => {
                    const clipWidthPx =
                      (clip.end_time - clip.start_time) *
                      effectivePixelsPerSecond;
                    const dynamicThreshold = clipWidthPx * 0.25; // 25% of clip width

                    const previousClipsDuration = clips
                      .slice(0, index)
                      .reduce((acc, c) => acc + (c.end_time - c.start_time), 0);

                    const clipStartPos =
                      previousClipsDuration * effectivePixelsPerSecond;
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
                      />
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Timeline;
