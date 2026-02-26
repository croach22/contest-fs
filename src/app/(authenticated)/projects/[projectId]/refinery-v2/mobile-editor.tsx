"use client";
import React, { useState } from "react";
import type { PlayerRef } from "@remotion/player";
import { Play, MessageSquare, X, Minus, Plus } from "lucide-react";
import { Canvas } from "@/components/nle-editor/editor/canvas/canvas";
import { useLoop } from "@/components/nle-editor/editor/utils/use-context";
import { useTimelineZoom } from "@/components/nle-editor/editor/timeline/utils/use-timeline-zoom";
import { useTimelineSize } from "@/components/nle-editor/editor/timeline/utils/use-timeline-size";
import { MIN_TIMELINE_ZOOM } from "@/components/nle-editor/editor/constants";
import { PlaybackControls } from "@/components/nle-editor/editor/playback-controls";
import { Timeline } from "@/components/nle-editor/editor/timeline/timeline";
import { TimelineContainer } from "@/components/nle-editor/editor/timeline/timeline-container";
import AssistantTab from "./components/assistant-tab";
import { LiteVersionBanner } from "./components/lite-version-banner";
import type { Project } from "@/types/project";

type MobileView = "video" | "chat";

interface MobileEditorProps {
  playerRef: React.RefObject<PlayerRef | null>;
  project: Project;
  isRefreshing: boolean;
  setIsRefreshing: (value: boolean) => void;
  assistantInput: string;
  setAssistantInput: (value: string) => void;
}

export function MobileEditor({
  playerRef,
  project,
  isRefreshing,
  setIsRefreshing,
  assistantInput,
  setAssistantInput,
}: MobileEditorProps) {
  const [view, setView] = useState<MobileView>("video");
  const loop = useLoop();
  const { zoom, setZoom } = useTimelineZoom();
  const { maxZoom, zoomStep } = useTimelineSize();

  return (
    <div className="flex flex-col w-full flex-1 min-h-0">

      {/* Lite version ribbon - sits between header and player */}
      <LiteVersionBanner project={project} />

      {/* Content area - relative so the chat drawer is positioned within it,
          keeping the tab bar always visible below. */}
      <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">

        {/* Player - flex-1 fills all space above controls + timeline */}
        <div className="flex-1 min-h-0 flex flex-col bg-neutral-950">
          <Canvas
            playerRef={playerRef}
            loop={loop}
            isRefreshing={isRefreshing}
          />
        </div>

        {/* Playback controls */}
        <PlaybackControls playerRef={playerRef} />

        {/* Timeline zoom controls */}
        <div className="flex-shrink-0 flex items-center justify-end gap-3 px-3 py-1 bg-neutral-950 border-t border-neutral-800/50">
          <button
            onClick={() => setZoom((prev) => Math.max(prev - zoomStep, MIN_TIMELINE_ZOOM))}
            className="p-1 text-neutral-400 hover:text-white transition-colors"
            aria-label="Zoom out timeline"
          >
            <Minus className="size-3.5" />
          </button>
          <span className="text-xs text-neutral-500 tabular-nums min-w-[3ch] text-center">
            {zoom === MIN_TIMELINE_ZOOM ? "Fit" : `${Math.round(zoom / zoomStep)}x`}
          </span>
          <button
            onClick={() => setZoom((prev) => Math.min(prev + zoomStep, maxZoom))}
            className="p-1 text-neutral-400 hover:text-white transition-colors"
            aria-label="Zoom in timeline"
          >
            <Plus className="size-3.5" />
          </button>
        </div>

        {/* Timeline */}
        <TimelineContainer playerRef={playerRef}>
          <Timeline playerRef={playerRef} isRefreshing={isRefreshing} />
        </TimelineContainer>

        {/* Backdrop - tap anywhere above the drawer to close */}
        {view === "chat" && (
          <div
            className="absolute inset-0 z-40 bg-black/50"
            onClick={() => setView("video")}
          />
        )}

        {/* Chat drawer - slides up as an overlay, never covers the tab bar */}
        {view === "chat" && (
          <div
            className="absolute inset-x-0 bottom-0 z-50 flex flex-col overflow-hidden shadow-2xl"
            style={{
              height: "72%",
              borderTopLeftRadius: "16px",
              borderTopRightRadius: "16px",
            }}
          >
            {/* Drawer handle + close */}
            <div className="relative flex-shrink-0 flex items-center justify-center py-3 bg-neutral-900 border-b border-neutral-800">
              <div className="w-10 h-1 rounded-full bg-neutral-600" />
              <button
                onClick={() => setView("video")}
                className="absolute right-4 text-neutral-400 hover:text-neutral-200 transition-colors"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Drawer body */}
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-editor-starter-bg">
              <AssistantTab
                project={project}
                playerRef={playerRef}
                onGoToEditor={() => setView("video")}
                isRefreshing={isRefreshing}
                setIsRefreshing={setIsRefreshing}
                input={assistantInput}
                onInputChange={setAssistantInput}
              />
            </div>
          </div>
        )}
      </div>

      {/* Tab bar - sibling of content area, never covered by the drawer */}
      <div className="flex-shrink-0 flex border-t border-neutral-800 bg-neutral-900 pb-safe">
        <button
          onClick={() => setView("video")}
          className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors ${
            view === "video"
              ? "text-white"
              : "text-neutral-500 hover:text-neutral-300"
          }`}
        >
          <Play
            className="size-5"
            fill={view === "video" ? "currentColor" : "none"}
          />
          <span className="text-xs font-medium">Video</span>
        </button>

        <button
          onClick={() => setView("chat")}
          className={`flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-colors ${
            view === "chat"
              ? "text-white"
              : "text-neutral-500 hover:text-neutral-300"
          }`}
        >
          <MessageSquare
            className="size-5"
            fill={view === "chat" ? "currentColor" : "none"}
          />
          <span className="text-xs font-medium">Chat</span>
        </button>
      </div>
    </div>
  );
}
