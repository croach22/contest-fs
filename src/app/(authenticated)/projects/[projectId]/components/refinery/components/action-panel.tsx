import { createElement, useRef, useState } from "react";
import VideoLibrary from "./video-library";
import type { Project, ProjectClip } from "@/types/project";
import type { Album } from "@/types/album";
import AlternateTakes from "./outline/outline";
import { Asset } from "@/types/asset";
import { Clapperboard, FilmIcon, SearchIcon, SparkleIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChatPage } from "./chat";
import { useDndScrolling } from "react-dnd-scrolling";
import { getVideoClips } from "@/lib/project";
import ProjectScenes from "./storyboard/project-scenes";

type Tab = "assistant" | "project-search" | "alternate-takes" | "storyboard";

interface ActionPanelProps {
  project: Project;
  setClips: (newClips: ProjectClip[]) => void;
  folder: Album;
  setFolder: (folder: Album) => void;
  selectedClip: ProjectClip | null;
  onClipSelection: (clip: ProjectClip | null) => void;
  setPlaybackState: (state: boolean) => void;
  assets: Asset[];
  isRefreshing: boolean;
  setIsRefreshing: (state: boolean) => void;
  currentTime: number;
}

export default function ActionPanel({
  project,
  setClips,
  folder,
  setFolder,
  selectedClip,
  onClipSelection,
  setPlaybackState,
  assets,
  isRefreshing,
  setIsRefreshing,
  currentTime,
}: Readonly<ActionPanelProps>) {
  const ref = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<Tab>("assistant");
  const handlePlaybackStateChange = (state: boolean) => {
    setPlaybackState(state);
  };

  const renderTabButton = (tab: Tab, T: React.ElementType, label: string) => {
    return (
      <button
        className={cn(
          `w-full p-3 flex flex-col items-center gap-1 rounded-md transition-all disabled:hover:bg-inherit`,
          activeTab === tab
            ? "bg-neutral-700"
            : "bg-neutral-900 hover:bg-neutral-700",
          isRefreshing && tab != "assistant" && "animate-pulse",
        )}
        onClick={() => setActiveTab(tab)}
        disabled={isRefreshing}
      >
        {createElement(T, { className: "size-4 text-neutral-200" })}
        <span className="text-neutral-200 text-xs font-medium">{label}</span>
      </button>
    );
  };

  useDndScrolling(ref);

  return (
    <div
      className="flex border-r h-full border-neutral-500 overflow-hidden"
      ref={ref}
    >
      <div className="w-24 border-r border-neutral-500 flex flex-col p-3 space-y-2">
        {renderTabButton("assistant", SparkleIcon, "Assistant")}
        {renderTabButton("alternate-takes", FilmIcon, "Outline")}
        {renderTabButton("storyboard", Clapperboard, "Storyboard")}
        {renderTabButton("project-search", SearchIcon, "Search")}
      </div>

      <div className="flex-1 overflow-auto custom-scroll">
        <div
          className={cn("w-full h-full", activeTab !== "assistant" && "hidden")}
        >
          <ChatPage
            project={project}
            setClips={setClips}
            nextStep={() => {
              setActiveTab("alternate-takes");
            }}
            isRefreshing={isRefreshing}
            setIsRefreshing={setIsRefreshing}
          />
        </div>

        <div className={cn(activeTab !== "alternate-takes" && "hidden")}>
          <AlternateTakes
            assets={assets}
            clips={getVideoClips(project)}
            setClips={setClips}
            setPlaybackState={handlePlaybackStateChange}
            currentTime={currentTime}
          />
        </div>

        <div className={cn(activeTab !== "storyboard" && "hidden")}>
          <ProjectScenes projectId={project.id} />
        </div>

        {activeTab === "project-search" && (
          <VideoLibrary
            project={project}
            folder={folder}
            setFolder={setFolder}
            selectedClip={selectedClip}
            onClipSelection={onClipSelection}
            setPlaybackState={handlePlaybackStateChange}
          />
        )}
      </div>
    </div>
  );
}
