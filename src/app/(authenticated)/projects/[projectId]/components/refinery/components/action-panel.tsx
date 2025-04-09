import { useState } from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import VideoLibrary from "./video-library";
import { PlaybackState } from "@/enums/playback";
import type { Project, ProjectClip } from "@/types/project";
import type { Album } from "@/types/album";
import AlternateTakes from "./alternate-takes";
import { Asset } from '@/types/asset';

type Tab = "project-media" | "alternate-takes";

interface ActionPanelProps {
  project: Project;
  folder: Album;
  setFolder: (folder: Album) => void;
  setClips: (clips: ProjectClip[]) => void;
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
  const [activeTab, setActiveTab] = useState<Tab>("project-media");

  const handleAlternateTakeChange = (take: ProjectClip | null) => {
    // update selectedClip with the new take
    if (take) {
      setClips(
        project.project_clips.map((clip) =>
          clip.id === selectedClip?.id
            ? {
                ...clip,
                asset_id: take.asset_id,
                start_time: take.start_time,
                end_time: take.end_time,
              }
            : clip,
        ),
      );
    }
  };

  return (
    <div className="flex border-r h-full border-neutral-500 overflow-hidden">
      {/* Tab Navigation */}
      <div className="w-48 border-r border-neutral-500 flex flex-col p-3 space-y-2">
        <button
          className={`w-full py-2.5 px-3 flex items-center gap-3 rounded-md ${
            activeTab === "project-media"
              ? "bg-neutral-700"
              : "bg-black hover:bg-neutral-700"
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
        <button
          className={`w-full py-2.5 px-3 flex items-center gap-3 rounded-md ${
            activeTab === "alternate-takes"
              ? "bg-neutral-700"
              : "bg-black hover:bg-neutral-700"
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
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-auto">
        {activeTab === "project-media" && (
          <VideoLibrary
            project={project}
            folder={folder}
            setFolder={setFolder}
            selectedClip={selectedClip}
            onClipSelection={onClipSelection}
            setPlaybackState={setPlaybackState}
          />
        )}
        {activeTab === "alternate-takes" && (
          <AlternateTakes
            project={project}
            chapter={selectedClip}
            onAddToTimeline={handleAlternateTakeChange}
            assets={assets}
          />
        )}
      </div>
    </div>
  );
}
