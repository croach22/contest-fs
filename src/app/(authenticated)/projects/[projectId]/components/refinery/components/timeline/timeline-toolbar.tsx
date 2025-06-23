"use client";

import { FC } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  ZoomIn,
  ZoomOut,
  Scissors,
  Trash2,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  RotateCw,
} from "lucide-react";
import { MIN_ZOOM, MAX_ZOOM } from "./constants";

interface Props {
  zoom: number;
  setZoom: (v: number) => void;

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
}) => (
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

    <div className="text-xs text-neutral-400 w-10 text-center">{zoom}%</div>

    {/* divider */}
    <div className="mx-2 h-4 w-px bg-neutral-700" />

    {/* split */}
    <Button variant="ghost" size="icon" onClick={onSplit}>
      <Scissors className="h-4 w-4" />
    </Button>

    {/* delete left */}
    {/* TODO: Add correct icon */}
    <Button variant="ghost" size="icon" onClick={onDeleteLeft}>
      <Trash2 className="h-4 w-4" />
      <ArrowLeft className="h-3 w-3 -ml-1" />
    </Button>

    {/* delete right */}
    {/* TODO: Add correct icon */}
    <Button variant="ghost" size="icon" onClick={onDeleteRight}>
      <Trash2 className="h-4 w-4" />
      <ArrowRight className="h-3 w-3 -ml-1" />
    </Button>

    {/* divider */}
    <div className="mx-2 h-4 w-px bg-neutral-700" />

    {/* undo / redo */}
    {/* TODO: Add disabled if no before or after */}
    <Button variant="ghost" size="icon" onClick={onUndo} disabled={false}>
      <RotateCcw className="h-4 w-4" />
    </Button>
    <Button variant="ghost" size="icon" onClick={onRedo} disabled={false}>
      <RotateCw className="h-4 w-4" />
    </Button>
  </div>
);

export default TimelineToolbar;
