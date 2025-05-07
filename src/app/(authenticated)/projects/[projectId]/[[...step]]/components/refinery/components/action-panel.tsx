import { createElement, useState } from "react";
import VideoLibrary from "./video-library";
import type { Project, ProjectClip } from "@/types/project";
import type { Album } from "@/types/album";
import AlternateTakes from "./alternate-takes";
import { Asset } from "@/types/asset";
import { FilmIcon, ImagesIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type Tab = "project-media" | "alternate-takes";

interface ActionPanelProps {
  project: Project;
  setClips: (newClips: ProjectClip[]) => void;
  folder: Album;
  setFolder: (folder: Album) => void;
  selectedClip: ProjectClip | null;
  onClipSelection: (clip: ProjectClip | null) => void;
  setPlaybackState: (state: boolean) => void;
  assets: Asset[];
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
}: Readonly<ActionPanelProps>) {
  const [activeTab, setActiveTab] = useState<Tab>("alternate-takes");
  const handlePlaybackStateChange = (state: boolean) => {
    setPlaybackState(state);
  };

  const handleChapterUpdate = (updatedChapter: ProjectClip) => {
    onClipSelection(updatedChapter);
  };

  const handleChapterDelete = (chapterId: number) => {
    const newClips = project.project_clips.filter((clip) => clip.id !== chapterId);
    setClips(newClips);
  }

  const renderTabButton = (
    tab: Tab,
    T: React.ElementType,
    label: string,
  ) => {
    return (
      <button
        className={`w-full p-3 flex flex-col items-center gap-1 rounded-md transition-all ${
          activeTab === tab
            ? "bg-neutral-700"
            : "bg-neutral-900 hover:bg-neutral-700"
        }`}
        onClick={() => setActiveTab(tab)}
      >
        {createElement(T, { className: "size-4 text-neutral-200" })}
        <span className="text-neutral-200 text-xs font-medium">{label}</span>
      </button>
    );
  }

  return (
    <div className="flex border-r h-full border-neutral-500 overflow-hidden">
      <div className="w-24 border-r border-neutral-500 flex flex-col p-3 space-y-2">
        {renderTabButton(
          "alternate-takes",
          FilmIcon,
          "Outline",
        )}
        {renderTabButton(
          "project-media",
          ImagesIcon,
          "Media",
        )}
      </div>

      <div className="flex-1 overflow-auto custom-scroll">
        <div className={cn('p-4 flex flex-col gap-3', activeTab !== "alternate-takes" && 'hidden')}>
          {project.project_clips.map((clip) => (
            <AlternateTakes
              key={clip.id}
              project={project}
              chapter={clip}
              assets={assets}
              setClips={setClips}
              setPlaybackState={handlePlaybackStateChange}
              setChapter={handleChapterUpdate}
              onChapterDelete={handleChapterDelete}
            />
          ))}
        </div>

        {activeTab === "project-media" && (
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
