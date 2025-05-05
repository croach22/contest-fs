import React, { useMemo, useRef } from "react";
import { useDrag, useDrop } from "react-dnd";
import type { Asset } from "@/types/asset";
import { GripVertical, Trash2 } from "lucide-react";
import type { ProjectClip } from "@/types/project";
import { cn } from "@/lib/utils";
import { SpriteSheet, sheetForTime } from "@/utils/trickplay";
import { useSpriteSheets } from "@/hooks/use-sprites";
import { DRAG_TYPE_TIMELINE_CLIP } from "../../types/dnd-types";
interface TimelineClipProps {
  clip: ProjectClip;
  index: number;
  title: string;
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
  isHighlighted?: boolean;
  isDropTargetLeft?: boolean;
  isDropTargetRight?: boolean;
  onMouseUpDrag: (e: React.MouseEvent) => void;
}

export default function TimelineClip({
  clip,
  index,
  title,
  moveClip,
  updateClipTimes,
  assets,
  pixelsPerSecond,
  isSelected,
  onSelect,
  onDelete,
  isHighlighted,
  isDropTargetLeft,
  isDropTargetRight,
  onMouseUpDrag,
}: TimelineClipProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [{ isDragging }, drag] = useDrag({
    type: DRAG_TYPE_TIMELINE_CLIP,
    item: { index },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  });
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
  const clipDuration = clip.end_time - clip.start_time;
  const widthPx = clipDuration * pixelsPerSecond;
  const { data: sheets } = useSpriteSheets(
    asset?.variants?.hls?.trickplay?.video_url,
  );

  // One keyframe per second
  const frameCount = Math.max(1, Math.ceil(clipDuration));
  const keyframeTimes = useMemo(
    () => Array.from({ length: frameCount }, (_, i) => clip.start_time + i),
    [clip.start_time, frameCount],
  );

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
        "group relative flex flex-col h-28 p-2 border rounded-md overflow-hidden transition-colors duration-200",
        isSelected
          ? "bg-neutral-600 border-white"
          : "border-neutral-700 bg-neutral-800",
        isHighlighted && "ring-2 ring-yellow-500",
        isDropTargetLeft && "border-l-4 border-blue-500",
        isDropTargetRight && "border-r-4 border-blue-500",
      )}
      style={{ width: `${widthPx - 8}px`, opacity: isDragging ? 0.4 : 1 }}
      onClick={handleClipClick}
    >
      {isSelected && (
        <button
          onClick={handleDeleteClick}
          className="absolute top-1.5 right-2 p-1 bg-white hover:bg-red-600 rounded-full z-10"
          aria-label="Delete clip"
        >
          <Trash2 className="w-3.5 h-3.5 text-red-500" />
        </button>
      )}

      <div className="flex items-center gap-2 mb-1">
        <GripVertical className="w-4 h-4 text-white/70 cursor-move" />
        <div className="text-xs font-medium text-white truncate">{title}</div>
      </div>

      <div className="flex w-full h-full items-center gap-0 bg-neutral-900 overflow-hidden">
        {sheets &&
          keyframeTimes.map((time, idx) => (
            <KeyframeTile
              key={idx}
              sheets={sheets}
              time={time}
              className="flex-1 h-full"
            />
          ))}
      </div>

      <div
        className="absolute left-0 top-0 bottom-0 w-1 bg-white/20 cursor-col-resize hover:bg-white/40 group-hover:bg-white/30"
        onMouseDown={handleLeftDrag}
      />
      <div
        className="absolute right-0 top-0 bottom-0 w-1 bg-white/20 cursor-col-resize hover:bg-white/40 group-hover:bg-white/30"
        onMouseDown={handleRightDrag}
      />
    </div>
  );
}

function KeyframeTile({
  sheets,
  time,
  className,
}: {
  sheets: SpriteSheet[];
  time: number;
  className?: string;
}) {
  /* pick the correct sheet for this timestamp */
  const { sheet, idx } = sheetForTime(time, sheets);

  const col = idx % sheet.cols;
  const row = Math.floor(idx / sheet.cols);
  const stepX = 100 / (sheet.cols - 1);
  const stepY = 100 / (sheet.rows - 1);
  const isPortrait = sheet.h > sheet.w;

  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{
        backgroundImage: `url(${sheet.url})`,
        backgroundSize: `${sheet.cols * 100}% ${sheet.rows * 100}%`,
        backgroundPosition: `${col * stepX}% ${row * stepY}%`,
        backgroundRepeat: "no-repeat",
        height: `${isPortrait ? "100%" : "35%"}`,
      }}
    />
  );
}
