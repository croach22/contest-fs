import React, { useEffect, useMemo, useRef } from "react";
import { useDrag, useDrop } from "react-dnd";
import type { Asset } from "@/types/asset";
import { ArrowLeftRight, Trash2 } from "lucide-react";
import type { ProjectClip } from "@/types/project";
import { cn } from "@/lib/utils";
import { useSpriteSheets } from "@/hooks/use-sprites";
import { DRAG_TYPE_TIMELINE_CLIP } from "../../types/dnd-types";
import KeyframeTile from "@/components/keyframe-tile";
import { getEmptyImage } from "react-dnd-html5-backend";
interface TimelineClipProps {
  clip: ProjectClip;
  index: number;
  moveClip: (dragIndex: number, hoverIndex: number) => void;
  updateClipTimes: (
    clipId: number,
    newStart: number,
    newEnd: number,
    side?: "start" | "end",
  ) => void;
  assets: Asset[];
  pixelsPerSecond: number;
  isSelected: boolean;
  onSelect: (clip: ProjectClip) => void;
  onDelete: (clipId: number) => void;
  isReplacing?: boolean;
  isDropTargetLeft?: boolean;
  isDropTargetRight?: boolean;
  onMouseUpDrag: (e: React.MouseEvent) => void;
}

export default function TimelineClip({
  clip,
  index,
  moveClip,
  updateClipTimes,
  assets,
  pixelsPerSecond,
  isSelected,
  onSelect,
  onDelete,
  isReplacing,
  isDropTargetLeft,
  isDropTargetRight,
  onMouseUpDrag,
}: TimelineClipProps) {
  const ref = useRef<HTMLDivElement>(null);
  const clipDuration = clip.end_time - clip.start_time;
  const [{ isDragging }, drag, preview] = useDrag(() => ({
    type: DRAG_TYPE_TIMELINE_CLIP,
    item: {
      type: DRAG_TYPE_TIMELINE_CLIP,
      clipId: clip.id,
      index,
      durationSec: clipDuration,
    },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  }));

  useEffect(() => {
    preview(getEmptyImage(), { captureDraggingState: true });
  }, [preview]);
  const [, drop] = useDrop({
    accept: DRAG_TYPE_TIMELINE_CLIP,
    hover: (item: { index: number }) => {
      if (item.index !== index) {
        moveClip(item.index, index);
        item.index = index;
      }
    },
  });
  drag(drop(ref));

  const asset = useMemo(
    () => assets.find((a) => a.id === clip.asset_id),
    [clip.asset_id, assets],
  );
  const totalDurationSec = (asset?.variants?.p1080?.duration_in_ms ?? 0) / 1000;
  const widthPx = clipDuration * pixelsPerSecond;
  const { data: sheets } = useSpriteSheets(
    asset?.variants?.hls?.trickplay?.video_url,
  );

  // frameCount is based on: clipDuration and pixelPerSecond.
  // each keyframe is 50px wide, so we calculate how many keyframes fit in the clip duration
  // and then adjust based on zoom level.
  const frameCount = Math.ceil((clipDuration * pixelsPerSecond) / 50);
  // keyframe times are calculated based on the clip duration and the number of frames.
  // each keyframe is spaced out by 50 pixels, so we calculate the time for each keyframe
  // based on the clip's start time and the pixel per second rate.
  const keyframeTimes = useMemo(() => {
    const times: number[] = [];
    if (frameCount <= 0 || clipDuration <= 0) return times;
    for (let i = 0; i < frameCount; i++) {
      const time = clip.start_time + (i * clipDuration) / frameCount;
      times.push(time);
    }
    return times;
  }, [frameCount, clipDuration, clip.start_time]);

  const handleLeftDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const initialStart = clip.start_time;
    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaSec = (moveEvent.clientX - startX) / pixelsPerSecond;
      let newStart = Math.max(0, initialStart + deltaSec);
      const safeEnd = Math.min(clip.end_time, totalDurationSec);
      newStart = Math.min(newStart, safeEnd - 0.1);
      updateClipTimes(clip.id, newStart, clip.end_time, "start");
    };
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener(
      "mouseup",
      () => {
        onMouseUpDrag(e);
        document.removeEventListener("mousemove", onMouseMove);
      },
      { once: true },
    );
  };

  const handleRightDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const initialEnd = clip.end_time;
    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaSec = (moveEvent.clientX - startX) / pixelsPerSecond;
      let newEnd = Math.min(totalDurationSec, initialEnd + deltaSec);
      newEnd = Math.max(newEnd, clip.start_time + 0.1);
      updateClipTimes(clip.id, clip.start_time, newEnd, "end");
    };
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener(
      "mouseup",
      () => {
        onMouseUpDrag(e);
        document.removeEventListener("mousemove", onMouseMove);
      },
      { once: true },
    );
  };

  const handleClipClick = () => onSelect(clip);
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(clip.id);
  };

  return (
    <div
      ref={ref}
      className={cn(
        "group relative flex flex-col h-20 p-0.5 rounded-[5px] overflow-hidden transition-colors duration-200",
        isSelected ? "bg-white" : "bg-neutral-700",
        isReplacing && "ring-2 ring-blue-500",
        // bg only on the left/right side with gradient
        isDropTargetLeft && "bg-gradient-to-l from-current to-blue-500",
        isDropTargetRight && "bg-gradient-to-r from-current to-blue-500",
      )}
      style={{ width: `${widthPx - 4}px`, opacity: isDragging ? 0 : 1 }}
      onClick={handleClipClick}
    >
      {isReplacing && (
        <div
          className="absolute inset-0 flex items-center justify-center
                      pointer-events-none select-none font-medium z-30 bg-blue-500/40
                      text-neutral-50 text-xs tracking-wide"
        >
          <ArrowLeftRight className="size-3 mr-1" /> Replace
        </div>
      )}
      {isSelected && (
        <button
          onClick={handleDeleteClick}
          className="absolute top-1.5 right-2 p-1 bg-white hover:bg-red-600 rounded-full z-10"
          aria-label="Delete clip"
        >
          <Trash2 className="w-3.5 h-3.5 text-red-500" />
        </button>
      )}

      <div className="flex w-full h-full items-center gap-0 bg-neutral-900 overflow-hidden rounded-[5px]">
        {sheets &&
          keyframeTimes.map((time, idx) => (
            <KeyframeTile
              key={idx}
              sheets={sheets}
              time={time}
              className="flex-1 h-full"
              style={{
                minWidth: "50px", // ensure it has a minimum width
                maxWidth: "50px", // ensure it has a maximum width
              }}
            />
          ))}
      </div>

      <div
        className="absolute left-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-white/40"
        onMouseDown={handleLeftDrag}
      />
      <div
        className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-white/40"
        onMouseDown={handleRightDrag}
      />
    </div>
  );
}
