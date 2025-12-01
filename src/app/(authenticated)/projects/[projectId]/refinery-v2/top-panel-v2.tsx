"use client";
import React from "react";
import { PlayerRef } from "@remotion/player";
import { Canvas } from "@/components/nle-editor/editor/canvas/canvas";
import { Inspector } from "@/components/nle-editor/editor/inspector/inspector";
import { useLoop } from "@/components/nle-editor/editor/utils/use-context";
import type { Album } from "@/types/album";
import type { Project, ProjectClip } from "@/types/project";
import {
  SparkleIcon,
  FilmIcon,
  SearchIcon,
  LayoutGrid,
  CaptionsIcon,
} from "lucide-react";
import ProjectScenes from "./storyboard/project-scenes";
import MediaTab from "./components/media-tab";
import AssistantTab from "./components/assistant-tab";
import CaptionsPanel from "./components/captions-panel";

export type V2Tab =
  | "assistant"
  | "editor"
  | "media"
  | "storyboard"
  | "captions";

const INSPECTOR_OPEN_TABS: V2Tab[] = ["editor", "captions"];

export default function TopPanelV2({
  playerRef,
  active,
  onChange,
  folder,
  project,
  isRefreshing,
  setIsRefreshing,
  assistantInput,
  setAssistantInput,
}: {
  playerRef: React.RefObject<PlayerRef | null>;
  active: V2Tab;
  onChange: (tab: V2Tab) => void;
  folder: Album;
  project: Project;
  isRefreshing: boolean;
  setIsRefreshing: (value: boolean) => void;
  assistantInput: string;
  setAssistantInput: (value: string) => void;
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
          <TabButton tab="assistant" icon={SparkleIcon} label="Assistant" />
          <TabButton tab="editor" icon={FilmIcon} label="Editor" />
          <TabButton tab="media" icon={SearchIcon} label="Search" />
          <TabButton tab="storyboard" icon={LayoutGrid} label="Storyboard" />
          <TabButton tab="captions" icon={CaptionsIcon} label="Captions" />
        </div>

        {/* Main content + player + inspector */}
        <div className="flex flex-1 flex-row">
          {active === "captions" && <CaptionsPanel />}
          {active === "media" && (
            <div className="flex-1 w-full overflow-auto custom-scroll bg-editor-starter-bg">
              <MediaTab
                project={project}
                folder={localFolder}
                setFolder={setLocalFolder}
                selectedClip={null as unknown as ProjectClip | null}
                onClipSelection={() => {}}
                setPlaybackState={() => {}}
              />
            </div>
          )}
          {active === "assistant" && (
            <div className="flex-1 w-full overflow-auto custom-scroll bg-editor-starter-bg">
              <AssistantTab
                project={project}
                playerRef={playerRef}
                onGoToEditor={() => onChange("editor")}
                isRefreshing={isRefreshing}
                setIsRefreshing={setIsRefreshing}
                input={assistantInput}
                onInputChange={setAssistantInput}
              />
            </div>
          )}
          {active === "storyboard" && (
            <div className="flex-1 w-full overflow-auto custom-scroll bg-editor-starter-bg">
              <ProjectScenes projectId={project.id} />
            </div>
          )}

          <div className="flex flex-1 flex-row bg-editor-starter-bg relative">
            <Canvas
              playerRef={playerRef}
              loop={loop}
              isRefreshing={isRefreshing}
            />
            {INSPECTOR_OPEN_TABS.includes(active) ? <Inspector /> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
