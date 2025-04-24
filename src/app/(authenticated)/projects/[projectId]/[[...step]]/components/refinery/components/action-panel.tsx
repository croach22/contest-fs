import { useState } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import VideoLibrary from "./video-library";
import { PlaybackState, PlaybackSource } from "@/enums/playback";
import type { Project, ProjectClip } from "@/types/project";
import type { Album } from "@/types/album";
import AlternateTakes from "./alternate-takes";
import { Asset } from "@/types/asset";

type Tab = "project-media" | "alternate-takes";

interface ActionPanelProps {
  project: Project;
  setClips: (newClips: ProjectClip[]) => void;
  folder: Album;
  setFolder: (folder: Album) => void;
  selectedClip: ProjectClip | null;
  onClipSelection: (clip: ProjectClip | null) => void;
  setPlaybackState: (playbackState: PlaybackState) => void;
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
  const [currentPlaybackState, setCurrentPlaybackState] =
    useState<PlaybackState>({
      source: PlaybackSource.PREVIEW,
      isPlaying: false,
    });

  const handlePlaybackStateChange = (state: PlaybackState) => {
    setCurrentPlaybackState(state);
    setPlaybackState(state);
  };

  const handleChapterUpdate = (updatedChapter: ProjectClip) => {
    onClipSelection(updatedChapter);
  };

  return (
    <div className="flex border-r h-full border-neutral-500 overflow-hidden">
      <div className="w-48 border-r border-neutral-500 flex flex-col p-3 space-y-2">
        <button
          className={`w-full py-2.5 px-3 flex items-center gap-3 rounded-md transition-all ${
            activeTab === "alternate-takes"
              ? "bg-neutral-700"
              : "bg-neutral-900 hover:bg-neutral-700 "
          }`}
          onClick={() => setActiveTab("alternate-takes")}
        >
          <Icon
            icon="bi:layers"
            className="text-neutral-200 size-5 flex-shrink-0"
          />
          <span className="text-neutral-200 text-sm font-medium">
            Alternate Takes
          </span>
        </button>
        <button
          className={`w-full py-2.5 px-3 flex items-center gap-3 rounded-md transition-all ${
            activeTab === "project-media"
              ? "bg-neutral-700"
              : "bg-neutral-900 hover:bg-neutral-700"
          }`}
          onClick={() => setActiveTab("project-media")}
        >
          <Icon
            icon="bi:camera-video"
            className="text-neutral-200 size-5 flex-shrink-0"
          />
          <span className="text-neutral-200 text-sm font-medium">
            Project Media
          </span>
        </button>
      </div>

      <div className="flex-1 overflow-auto">
        {activeTab === "alternate-takes" && (
          <AlternateTakes
            project={project}
            chapter={selectedClip}
            assets={assets}
            setClips={setClips}
            setChapter={handleChapterUpdate}
            currentPlaybackState={currentPlaybackState}
          />
        )}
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
