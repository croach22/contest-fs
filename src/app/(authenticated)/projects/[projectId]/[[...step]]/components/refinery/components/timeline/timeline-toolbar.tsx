"use client";
import { FC } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { ZoomIn, ZoomOut } from "lucide-react";
import { MIN_ZOOM, MAX_ZOOM } from "./constants";

interface Props {
  zoom: number;
  setZoom: (v: number) => void;
}

const TimelineToolbar: FC<Props> = ({ zoom, setZoom }) => (
  <div className="h-10 border-b border-neutral-700 flex items-center px-4">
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
      onValueChange={([v]) => setZoom(v)}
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
);

export default TimelineToolbar;
