"use client";

import React, { useState, useRef } from "react";
import { TimelineProps } from "./types";
import { BASE_PX_PER_SECOND } from "./constants";
import TimelineCanvas from "./timeline-canvas";
import TimelineToolbar from "./timeline-toolbar";
import type { ProjectClip } from "@/types/project";
import { indexAndOffset } from "@/lib/project";

export const Timeline: React.FC<TimelineProps> = (props) => {
  const [zoom, setZoom] = useState(100);

  // simple past / future stacks
  const past = useRef<ProjectClip[][]>([]);
  const future = useRef<ProjectClip[][]>([]);

  const pushPast = (snapshot: ProjectClip[]) => {
    past.current.push(snapshot);
    future.current = []; // clear redo on new action
  };

  // Helper function to apply changes
  // This will update the clips in the parent component

  const apply = (next: ProjectClip[]) => props.setClips(next);

  // Actions
  const splitAtHead = () => {
    const { idx, offset } = indexAndOffset(props.currentTime, props.clips);
    if (idx === -1 || offset <= 0) return;

    pushPast(props.clips);
    const clip = props.clips[idx];

    const left: ProjectClip = {
      ...clip,
      end_time: clip.start_time + offset,
    };
    const right: ProjectClip = {
      ...clip,
      start_time: clip.start_time + offset,
      id: -1,
    };

    apply([
      ...props.clips.slice(0, idx),
      left,
      right,
      ...props.clips.slice(idx + 1),
    ]);
  };

  const deleteLeft = () => {
    const { idx, offset } = indexAndOffset(props.currentTime, props.clips);
    if (idx === -1 || offset <= 0) return;

    pushPast(props.clips);
    const clip = props.clips[idx];
    const trimmed: ProjectClip = {
      ...clip,
      start_time: clip.start_time + offset,
    };

    apply([
      ...props.clips.slice(0, idx),
      trimmed,
      ...props.clips.slice(idx + 1),
    ]);
  };

  const deleteRight = () => {
    const { idx, offset } = indexAndOffset(props.currentTime, props.clips);
    if (idx === -1) return;

    const clipDur = props.clips[idx].end_time - props.clips[idx].start_time;
    if (offset >= clipDur) return; // nothing on the right side

    pushPast(props.clips);
    const clip = props.clips[idx];
    const trimmed: ProjectClip = {
      ...clip,
      end_time: clip.start_time + offset,
    };

    apply([
      ...props.clips.slice(0, idx),
      trimmed,
      ...props.clips.slice(idx + 1),
    ]);
  };

  const undo = () => {
    if (past.current.length === 0) return;
    future.current.push(props.clips);
    apply(past.current.pop()!);
  };

  const redo = () => {
    if (future.current.length === 0) return;
    past.current.push(props.clips);
    apply(future.current.pop()!);
  };

  // Calculate effective pixels per second based on zoom level
  const effectivePixelsPerSecond = (BASE_PX_PER_SECOND * zoom) / 100;

  return (
    <div className="h-full flex flex-col bg-neutral-900">
      <TimelineToolbar
        zoom={zoom}
        setZoom={setZoom}
        onSplit={splitAtHead}
        onDeleteLeft={deleteLeft}
        onDeleteRight={deleteRight}
        onUndo={undo}
        onRedo={redo}
        past={past.current}
        future={future.current}
      />

      <TimelineCanvas
        {...props}
        zoom={zoom}
        setZoom={setZoom}
        pushHistory={pushPast}
        onSplit={splitAtHead}
        effectivePixelsPerSecond={effectivePixelsPerSecond}
      />
    </div>
  );
};

export default Timeline;
