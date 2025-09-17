"use client";
import React from "react";
import { PlayerRef } from "@remotion/player";
import { Canvas } from "@/components/nle-editor/editor/canvas/canvas";
import { Inspector } from "@/components/nle-editor/editor/inspector/inspector";
import { useLoop } from "@/components/nle-editor/editor/utils/use-context";
import type { Album } from "@/types/album";
import type { Project, ProjectClip } from "@/types/project";
import VideoLibrary from "@/app/(authenticated)/projects/[projectId]/components/refinery/components/video-library";
import { SparkleIcon, FilmIcon, SearchIcon, LayoutGrid } from "lucide-react";
import ProjectScenes from "./storyboard/project-scenes";

export type V2Tab = "editor" | "assistant" | "outline" | "media" | "storyboard";

export default function TopPanelV2({
  playerRef,
  active,
  onChange,
  folder,
  project,
}: {
  playerRef: React.RefObject<PlayerRef | null>;
  active: V2Tab;
  onChange: (tab: V2Tab) => void;
  folder: Album;
  project: Project;
}) {
  const loop = useLoop();
  const [localFolder, setLocalFolder] = React.useState<Album>(folder);

  const TabButton = ({
    tab,
    icon: Icon,
    label,
  }: {
    tab: V2Tab;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
  }) => (
    <button
      className={`w-full p-3 flex flex-col items-center gap-1 rounded-md transition-all ${
        active === tab
          ? "bg-neutral-700"
          : "bg-neutral-900 hover:bg-neutral-700"
      }`}
      onClick={() => onChange(tab)}
      title={label}
    >
      <Icon className="size-4 text-neutral-200" />
      <span className="text-neutral-200 text-xs font-medium">{label}</span>
    </button>
  );

  return (
    <div className="relative h-full w-full flex-1">
      <div className="absolute flex h-full w-full flex-row">
        {/* Left rail with tabs */}
        <div className="w-24 shrink-0 border-r border-neutral-700 bg-editor-starter-bg flex flex-col p-3 space-y-2">
          <TabButton tab="editor" icon={FilmIcon} label="Editor" />
          <TabButton tab="assistant" icon={SparkleIcon} label="Assistant" />
          <TabButton tab="outline" icon={FilmIcon} label="Outline" />
          <TabButton tab="media" icon={SearchIcon} label="Search" />
          <TabButton tab="storyboard" icon={LayoutGrid} label="Storyboard" />
        </div>

        {/* Main content + player + inspector */}
        <div className="flex flex-1 flex-row">
          {active !== "editor" && (
            <div className="flex-1 overflow-auto custom-scroll bg-editor-starter-bg">
              {active === "media" && (
                <VideoLibrary
                  project={project}
                  folder={localFolder}
                  setFolder={setLocalFolder}
                  selectedClip={null as unknown as ProjectClip | null}
                  onClipSelection={() => {}}
                  setPlaybackState={() => {}}
                />
              )}
              {active === "assistant" && (
                <div className="p-4 text-sm text-neutral-300">
                  Assistant coming soon.
                </div>
              )}
              {active === "outline" && (
                <div className="p-4 text-sm text-neutral-300">
                  Outline coming soon.
                </div>
              )}
              {active === "storyboard" && (
                <ProjectScenes projectId={project.id} />
              )}
            </div>
          )}

          <Canvas playerRef={playerRef} loop={loop} />
          <Inspector />
        </div>
      </div>
    </div>
  );
}
