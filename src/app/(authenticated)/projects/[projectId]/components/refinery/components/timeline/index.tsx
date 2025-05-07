"use client";
import React, { useState } from "react";
import { TimelineProps } from "./types";
import { BASE_PX_PER_SECOND } from "./constants";
import TimelineToolbar from "./timeline-toolbar";
import TimelineCanvas from "./timeline-canvas";

const Timeline: React.FC<TimelineProps> = (props) => {
  const [zoom, setZoom] = useState(100);
  const effectivePixelsPerSecond = (BASE_PX_PER_SECOND * zoom) / 100;

  return (
    <div className="h-full flex flex-col bg-neutral-900">
      <TimelineToolbar zoom={zoom} setZoom={setZoom} />
      <TimelineCanvas
        {...props}
        effectivePixelsPerSecond={effectivePixelsPerSecond}
        zoom={zoom}
      />
    </div>
  );
};

export default Timeline;
