import type React from "react";
import { useMemo, useRef } from "react";
import { useDrag, useDrop } from "react-dnd";
import type { Asset } from "@/types/asset";
import { DRAG_TYPE_TIMELINE_CLIP } from "../types/dnd-types";
import { GripVertical, Trash2 } from "lucide-react";
import Image from "next/image";
import { ProjectClip } from "@/types/project";
import { cn } from "@/lib/utils";

interface TimelineClipProps {
  clip: ProjectClip;
  index: number;
  title: string;
  moveClip: (dragIndex: number, hoverIndex: number) => void;
  updateClipTimes: (clipId: number, newStart: number, newEnd: number) => void;
  assets: Asset[];
  pixelsPerSecond: number;
  isSelected: boolean;
  onSelect: (clip: ProjectClip) => void;
  onDelete: (clipId: number) => void;
  isHighlighted?: boolean;
  isDropTargetLeft?: boolean;
  isDropTargetRight?: boolean;
}

const TimelineClip: React.FC<TimelineClipProps> = ({
  pixelsPerSecond,
  clip,
  index,
  title,
  moveClip,
  updateClipTimes,
  assets,
  isSelected,
  onSelect,
  onDelete,
  isHighlighted,
  isDropTargetLeft,
  isDropTargetRight,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  const [{ isDragging }, drag] = useDrag({
    type: DRAG_TYPE_TIMELINE_CLIP,
    item: { index },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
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

  const opacity = isDragging ? 0.4 : 1;

  const asset = useMemo(() => {
    return assets.find((a) => a.id === clip.asset_id);
  }, [clip.asset_id, assets]);

  const totalDurationSec = useMemo(() => {
    if (!asset) return 0;
    const duration = asset.variants?.p1080?.duration_in_ms ?? 0;
    return duration / 1000;
  }, [asset]);

  const clipDuration = clip.end_time - clip.start_time;
  const widthPx = clipDuration * pixelsPerSecond;

  const handleLeftDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const initialStart = clip.start_time;
    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaPx = moveEvent.clientX - startX;
      const deltaSec = deltaPx / pixelsPerSecond;
      let newStart = initialStart + deltaSec;
      if (newStart < 0) newStart = 0;
      const safeEnd = Math.min(clip.end_time, totalDurationSec);
      if (newStart > safeEnd - 0.1) newStart = safeEnd - 0.1;
      updateClipTimes(clip.id, newStart, clip.end_time);
    };

    const onMouseUp = () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  };

  const handleRightDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const initialEnd = clip.end_time;
    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaPx = moveEvent.clientX - startX;
      const deltaSec = deltaPx / pixelsPerSecond;
      let newEnd = initialEnd + deltaSec;
      if (newEnd > totalDurationSec) newEnd = totalDurationSec;
      if (newEnd < clip.start_time + 0.1) newEnd = clip.start_time + 0.1;
      updateClipTimes(clip.id, clip.start_time, newEnd);
    };

    const onMouseUp = () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  };

  const handleClipClick = () => {
    onSelect(clip);
  };

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(clip.id);
  };

  return (
    <div
      ref={ref}
      className={cn(
        "group relative flex flex-col h-28 p-2 gap-3 border rounded-md overflow-hidden transition-colors duration-200",
        isSelected
          ? "bg-neutral-600 border-white"
          : "border-neutral-700 bg-neutral-800",
        isHighlighted && "ring-2 ring-yellow-500",
        isDropTargetLeft && "border-l-4 border-blue-500",
        isDropTargetRight && "border-r-4 border-blue-500",
        isDropTargetLeft && "drop-target-pulse-left",
        isDropTargetRight && "drop-target-pulse-right",
      )}
      style={{
        width: `${widthPx - 8}px`,
        opacity,
      }}
      onClick={handleClipClick}
    >
      {/* Delete button - only visible when selected */}
      {isSelected && (
        <button
          className="absolute top-1.5 right-2 p-1 bg-white hover:bg-red-600 rounded-full z-10 transition-colors"
          onClick={handleDeleteClick}
          aria-label="Delete clip"
        >
          <Trash2 className="w-3.5 h-3.5 text-red-500" />
        </button>
      )}

      {/* Content */}
      <div className="relative flex items-center gap-2">
        <GripVertical className="w-4 h-4 text-white/70 cursor-move" />
        <div className="text-xs font-medium text-white truncate">{title}</div>
      </div>
      <div className="flex w-full items-center justify-center bg-neutral-900">
        <Image
          src={asset?.variants?.p1080?.thumbnail_url ?? ""}
          alt={asset?.display_name ?? "Thumbnail"}
          className="h-full"
          width={100}
          height={100}
        />
      </div>

      {/* Trim handles */}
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
};

export default TimelineClip;
