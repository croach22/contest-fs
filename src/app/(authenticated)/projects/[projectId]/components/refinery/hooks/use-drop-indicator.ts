import { useCallback, useEffect, useRef, useState } from "react";

import { ProjectClip } from "@/types/project";

import { useDrop } from "react-dnd";
import {
  ClipSearchCardDragObject,
  DRAG_TYPE_CLIP_SEARCH_CARD,
  DRAG_TYPE_LIBRARY_ITEM,
  DRAG_TYPE_TIMELINE_CLIP,
  LibraryItemDragObject,
  TimelineDragObject,
  TimelineClipDragObject,
} from "../types/dnd-types";
import { InsertMode } from "../components/timeline/types";
import { TIMELINE_PADDING } from "../components/timeline/constants";

export function useDropIndicator(
  clips: ProjectClip[],
  setClips: (newClips: ProjectClip[]) => void,
  effectivePixelsPerSecond: number,
  timelineRef: React.RefObject<HTMLDivElement>,
) {
  const dropRef = useRef<HTMLDivElement>(null);
  const [currentDragItem, setCurrentDragItem] =
    useState<TimelineDragObject | null>(null);

  const [dropIndicator, setDropIndicator] = useState<{
    show: boolean;
    position: number;
    mode: InsertMode;
    targetClipId?: number;
    insertIndex?: number;
  }>({
    show: false,
    position: TIMELINE_PADDING,
    mode: InsertMode.NONE,
    insertIndex: undefined,
  });

  const [{ isOver }, drop] = useDrop({
    accept: [
      DRAG_TYPE_LIBRARY_ITEM,
      DRAG_TYPE_CLIP_SEARCH_CARD,
      DRAG_TYPE_TIMELINE_CLIP,
    ],
    hover: (item: TimelineDragObject, monitor) => {
      setCurrentDragItem(item);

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

        const { mode, targetClipId, insertIndex } = calculateInsertPosition(
          clientOffset.x,
        );

        if (mode === InsertMode.REPLACE && targetClipId !== undefined) {
          const targetIndex = clips.findIndex(
            (clip) => clip.id === targetClipId,
          );
          if (targetIndex !== -1) {
            switch (itemType) {
              case DRAG_TYPE_LIBRARY_ITEM: {
                const libraryItem = item as LibraryItemDragObject;
                const defaultDuration = Math.min(
                  libraryItem.durationSec || 5,
                  5,
                );
                const newClip: ProjectClip = {
                  id: clips[targetIndex].id,
                  asset_id: libraryItem.assetId,
                  start_time: clips[targetIndex].start_time,
                  end_time: clips[targetIndex].start_time + defaultDuration,
                  position: clips[targetIndex].position,
                  search_mode: clips[targetIndex].search_mode,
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
                  search_mode: searchClip.searchMode,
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
          const targetIndex =
            insertIndex !== undefined
              ? Math.min(Math.max(insertIndex, 0), clips.length)
              : clips.length;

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
                start_time: 0,
                end_time: defaultDuration,
                position: targetIndex,
                search_mode: "visual",
              };

              const updated = [...clips];
              updated.splice(targetIndex, 0, newClip);
              setClips(updated.map((c, idx) => ({ ...c, position: idx })));

              break;
            }

            case DRAG_TYPE_CLIP_SEARCH_CARD: {
              const searchClip = item as ClipSearchCardDragObject;

              const newClip: ProjectClip = {
                id: newClipId,
                asset_id: searchClip.assetId,
                start_time: searchClip.startTime,
                end_time: searchClip.endTime,
                position: targetIndex,
                overview: searchClip.overview,
                search_mode: searchClip.searchMode,
              };

              const updated = [...clips];
              updated.splice(targetIndex, 0, newClip);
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

  /* Returns {show, position, mode, targetClipId?} */
  const calculateInsertPosition = useCallback(
    (clientX: number) => {
      if (!timelineRef.current) {
        return {
          show: false,
          position: TIMELINE_PADDING,
          mode: InsertMode.NONE,
          insertIndex: undefined,
        };
      }

      const timelineRect = timelineRef.current.getBoundingClientRect();
      const relativeX = clientX - timelineRect.left;

      const adjustedX = Math.max(TIMELINE_PADDING, relativeX);

      let insertPositionPx = adjustedX;
      let insertMode: InsertMode = InsertMode.NORMAL;
      let targetClipId: number | undefined;
      let insertIndex: number | undefined;
      const showIndicator = true;

      let runningPosition = TIMELINE_PADDING;
      const clipMetrics = clips.map((clip, index) => {
        const clipDur = Math.max(0, clip.end_time - clip.start_time);
        const clipWidthPx = clipDur * effectivePixelsPerSecond;
        const start = runningPosition;
        const end = start + clipWidthPx;
        runningPosition = end;
        return { clip, index, start, end };
      });

      const REPLACE_EDGE_PADDING = 8;
      if (clips.length > 0) {
        for (const metric of clipMetrics) {
          const replaceStart = metric.start + REPLACE_EDGE_PADDING;
          const replaceEnd = metric.end - REPLACE_EDGE_PADDING;
          if (
            replaceEnd > replaceStart &&
            adjustedX >= replaceStart &&
            adjustedX <= replaceEnd
          ) {
            insertMode = InsertMode.REPLACE;
            targetClipId = metric.clip.id;
            insertPositionPx = metric.start;
            insertIndex = metric.index;
            break;
          }
        }
      }

      if (insertMode === InsertMode.NORMAL) {
        const boundaries: Array<{ position: number; index: number }> = [
          { position: TIMELINE_PADDING, index: 0 },
        ];
        clipMetrics.forEach((metric) => {
          boundaries.push({
            position: metric.end,
            index: metric.index + 1,
          });
        });

        if (boundaries.length > 0) {
          let closest = boundaries[0];
          let minDistance = Math.abs(adjustedX - closest.position);
          for (const boundary of boundaries) {
            const distance = Math.abs(adjustedX - boundary.position);
            if (distance < minDistance) {
              minDistance = distance;
              closest = boundary;
            }
          }
          insertPositionPx = closest.position;
          insertIndex = closest.index;
        } else {
          insertPositionPx = TIMELINE_PADDING;
          insertIndex = 0;
        }
      }

      return {
        show: showIndicator,
        position: insertPositionPx,
        mode: insertMode,
        targetClipId,
        insertIndex,
      };
    },
    [clips, effectivePixelsPerSecond, timelineRef],
  );

  // Calculate drop indicator
  const calculateDropIndicatorWidth = useCallback(() => {
    if (!currentDragItem) return 5 * effectivePixelsPerSecond;

    if (currentDragItem.type === DRAG_TYPE_LIBRARY_ITEM) {
      const libraryItem = currentDragItem as LibraryItemDragObject;
      const durationSec = libraryItem.durationSec || 5;
      return Math.min(durationSec, 10) * effectivePixelsPerSecond;
    }

    if (currentDragItem.type === DRAG_TYPE_CLIP_SEARCH_CARD) {
      const searchClip = currentDragItem as ClipSearchCardDragObject;
      const startTime = searchClip.startTime || 0;
      const endTime = searchClip.endTime || 5;
      const clipDuration = endTime - startTime;
      return clipDuration * effectivePixelsPerSecond;
    }

    if (currentDragItem.type === DRAG_TYPE_TIMELINE_CLIP) {
      const timelineItem = currentDragItem as TimelineClipDragObject;
      const fallbackClip =
        clips[timelineItem.index] ??
        clips.find((c) => c.id === timelineItem.clipId);
      const duration =
        timelineItem.durationSec ||
        (fallbackClip ? fallbackClip.end_time - fallbackClip.start_time : 5);
      return Math.max(0.1, duration) * effectivePixelsPerSecond;
    }

    return 5 * effectivePixelsPerSecond;
  }, [clips, currentDragItem, effectivePixelsPerSecond]);

  const resetIndicator = () => {
    setDropIndicator({
      show: false,
      position: TIMELINE_PADDING,
      mode: InsertMode.NONE,
      targetClipId: undefined,
      insertIndex: undefined,
    });
    setCurrentDragItem(null);
  };

  useEffect(() => {
    if (!isOver && dropIndicator.show) {
      setDropIndicator({
        show: false,
        position: TIMELINE_PADDING,
        mode: InsertMode.NONE,
        targetClipId: undefined,
        insertIndex: undefined,
      });
    }
  }, [isOver, dropIndicator.show]);

  return {
    calculateDropIndicatorWidth,
    dropIndicator,
    dropRef,
    isOver,
  };
}
