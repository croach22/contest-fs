"use client";

import { FC, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ZoomIn, ZoomOut, RotateCcw, RotateCw } from "lucide-react";
import { MIN_ZOOM, MAX_ZOOM } from "./constants";
import SplitLeft from "@/components/icon/split-left";
import SplitRight from "@/components/icon/split-right";
import { ProjectClip } from "@/types/project";
import { cn } from "@/lib/utils";
import Split from "@/components/icon/split";

interface Props {
  zoom: number;
  setZoom: (v: number) => void;
  past: ProjectClip[][];
  future: ProjectClip[][];
  onSplit: () => void;
  onDeleteLeft: () => void;
  onDeleteRight: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

const TimelineToolbar: FC<Props> = ({
  zoom,
  setZoom,
  onSplit,
  onDeleteLeft,
  onDeleteRight,
  onUndo,
  onRedo,
  past,
  future,
}) => {
  useEffect(() => {
    // add ctrl/command + z and ctrl/command + shift + z for undo/redo
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === "z" || e.key === "Z")) {
        e.preventDefault();
        if (e.shiftKey) {
          onRedo();
        } else {
          onUndo();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onUndo, onRedo]);
  return (
    <div className="flex items-center gap-1 px-2 py-1 border-b border-neutral-800">
      {/* zoom out */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setZoom(Math.max(MIN_ZOOM, zoom - 25))}
        disabled={zoom <= MIN_ZOOM}
      >
        <ZoomOut className="h-4 w-4" />
      </Button>

      {/* slider */}
      <Slider
        value={[zoom]}
        min={MIN_ZOOM}
        max={MAX_ZOOM}
        step={25}
        className="w-32"
        onValueChange={([v]) => setZoom(v)}
      />

      {/* zoom in */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setZoom(Math.min(MAX_ZOOM, zoom + 25))}
        disabled={zoom >= MAX_ZOOM}
      >
        <ZoomIn className="h-4 w-4" />
      </Button>

      {/* divider */}
      <div className="mx-2 h-4 w-px bg-neutral-700" />

      {/* split */}
      <Button variant="ghost" size="icon" onClick={onSplit} aria-label="Split">
        <Split className="h-4 w-4 text-neutral-100" />
      </Button>

      {/* delete left */}
      <Button
        variant="ghost"
        size="icon"
        onClick={onDeleteLeft}
        aria-label="Cut Left"
      >
        <SplitLeft className="h-4 w-4 text-neutral-100" />
      </Button>

      {/* delete right */}
      <Button
        variant="ghost"
        size="icon"
        onClick={onDeleteRight}
        aria-label="Cut Right"
      >
        <SplitRight className="h-4 w-4" />
      </Button>

      {/* divider */}
      <div className="mx-2 h-4 w-px bg-neutral-700" />

      {/* undo / redo */}
      <Button
        variant="ghost"
        size="icon"
        onClick={onUndo}
        disabled={past.length === 0}
      >
        <RotateCcw
          className={cn("h-4 w-4", past.length === 0 && "text-neutral-500")}
        />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={onRedo}
        disabled={future.length === 0}
      >
        <RotateCw
          className={cn("h-4 w-4", future.length === 0 && "text-neutral-500")}
        />
      </Button>
    </div>
  );
};

export default TimelineToolbar;
