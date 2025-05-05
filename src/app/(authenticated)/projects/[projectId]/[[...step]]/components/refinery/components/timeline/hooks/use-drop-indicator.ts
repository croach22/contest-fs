import { useCallback, useEffect, useRef, useState } from "react";

import { ProjectClip } from "@/types/project";

import { useDrop } from "react-dnd";
import {
  DRAG_TYPE_LIBRARY_ITEM,
  DRAG_TYPE_CLIP_SEARCH_CARD,
  DRAG_TYPE_TIMELINE_CLIP,
  TimelineDragObject,
  LibraryItemDragObject,
  ClipSearchCardDragObject,
} from "../../../types/dnd-types";
import { TIMELINE_PADDING } from "../constants";
import { InsertMode } from "../types";

export function useDropIndicator(
  clips: ProjectClip[],
  setClips: (newClips: ProjectClip[]) => void,
  effectivePixelsPerSecond: number,
  timelineRef: React.RefObject<HTMLDivElement>,
) {
  const dropRef = useRef<HTMLDivElement>(null);
  const [currentDragItem, setCurrentDragItem] =
    useState<TimelineDragObject | null>();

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

  /* Returns {show, position, mode, targetClipId?} */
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
          const clipWidthPx = clipDur * effectivePixelsPerSecond;
          const startClips = clips.slice(0, i);
          const clipStartPx =
            startClips.reduce(
              (acc, c) => acc + (c.end_time - c.start_time),
              0,
            ) * effectivePixelsPerSecond;
          const clipEndPx = clipStartPx + clipWidthPx;

          if (adjustedX >= clipStartPx + 20 && adjustedX <= clipEndPx - 20) {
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

    return 5 * effectivePixelsPerSecond;
  }, [currentDragItem, effectivePixelsPerSecond]);

  const resetIndicator = () => {
    setDropIndicator({
      show: false,
      position: 0,
      mode: InsertMode.NONE,
      targetClipId: undefined,
    });
    setCurrentDragItem(null);
  };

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

  return {
    calculateDropIndicatorWidth,
    dropIndicator,
    dropRef,
    isOver,
  };
}
