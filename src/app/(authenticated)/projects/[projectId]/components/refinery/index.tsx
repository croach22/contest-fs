"use client";

import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import PreviewPlayer from "./components/preview-player";
import ActionPanel from "./components/action-panel";
import type { Project, ProjectClip, UpdateProject } from "@/types/project";
import type { Album } from "@/types/album";
import type { Asset } from "@/types/asset";
import projectsService from "@/services/projects.service";
import Timeline from "./components/timeline";
import ProcessingStatus from "../media-page/components/processing-status";
import RefineryMobileScreen from "./components/mobile-screen";
import { getVideoClips, withVideoClips } from "@/lib/project";

interface RefineryProps {
  project: Project;
  setProject: (project: Project | ((prevProject: Project) => Project)) => void;
  folder: Album;
  setFolder: (folder: Album) => void;
}

export default function RefineryPage({
  project,
  setProject,
  folder,
  setFolder,
}: Readonly<RefineryProps>) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasWindow, setHasWindow] = useState(false);
  const autosaveTimeout = useRef<NodeJS.Timeout | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackState, setPlaybackState] = useState<boolean>(false);

  const [selectedClip, setSelectedClip] = useState<ProjectClip | null>(null);
  const [scrubTime, setScrubTime] = useState<number | undefined>(undefined);

  const projectAssets = useMemo(() => {
    const folderAssets = folder.photos ?? [];
    const projectAssets =
      project.project_assets
        ?.map((asset) => asset.photos)
        .filter((v): v is Asset => v !== undefined) ?? [];
    return [...folderAssets, ...projectAssets];
  }, [project.project_assets, folder.photos]);

  const videoClips = useMemo(() => getVideoClips(project), [project]);

  // Calculate total duration
  const totalDuration = useMemo(() => {
    return videoClips.reduce(
      (acc, clip) => acc + (clip.end_time - clip.start_time),
      0,
    );
  }, [videoClips]);

  const handleClipSelection = (clip: ProjectClip | null) => {
    setSelectedClip(clip);
  };

  // Playback controls
  const handlePlayPause = useCallback(() => {
    setPlaybackState((prevState) => !prevState);
  }, []);

  const handleSeek = useCallback((time: number) => {
    setCurrentTime(time);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Don't handle space if user is typing in an input or textarea
      const activeElement = document.activeElement;
      if (
        activeElement?.tagName === "INPUT" ||
        activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      if (event.code === "Space") {
        event.preventDefault();
        handlePlayPause();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handlePlayPause]);

  const setProjectClips = (newClips: ProjectClip[]) => {
    const nextProject = withVideoClips(project, newClips);
    setProject(nextProject);
    resetAutosaveTimer(newClips);
  };

  const resetAutosaveTimer = useCallback((clips: ProjectClip[]) => {
    if (autosaveTimeout.current) {
      clearTimeout(autosaveTimeout.current);
    }
    autosaveTimeout.current = setTimeout(() => autosave(clips), 5_000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const autosave = (clips: ProjectClip[]) => {
    const next = withVideoClips(project, clips);
    const payload: UpdateProject = {
      id: project.id,
      name: project.name,
      organization_id: project.organization_id,
      folder_id: project.folder_id,
      project_assets: project.project_assets ?? [],
      project_tracks: next.project_tracks ?? [],
      created_time: project.created_time,
      modified_time: project.modified_time,
      step: project.step,
    };
    projectsService.replaceProject(project.id, payload);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHasWindow(true);
    }
    return () => {
      if (autosaveTimeout.current) {
        clearTimeout(autosaveTimeout.current);
      }
    };
  }, []);

  if (globalThis?.innerWidth < 768) {
    return <RefineryMobileScreen />;
  }

  return (
    hasWindow && (
      <div className="flex flex-col h-full w-full border-neutral-500 bg-neutral-900 overflow-hidden">
        <div className="flex-grow flex min-h-0 overflow-hidden">
          <div className="flex-1 border-r border-neutral-500 overflow-hidden">
            <ActionPanel
              project={project}
              setClips={setProjectClips}
              folder={folder}
              setFolder={setFolder}
              selectedClip={selectedClip}
              onClipSelection={handleClipSelection}
              setPlaybackState={setPlaybackState}
              assets={projectAssets}
              isRefreshing={isRefreshing}
              setIsRefreshing={setIsRefreshing}
              currentTime={currentTime}
            />
          </div>
          {isRefreshing ? (
            <div className="w-min h-full aspect-[9/16] p-4">
              <div className="flex flex-col gap-6 items-center justify-center w-full h-full bg-neutral-800 animate-pulse rounded-lg">
                <div className="animate-spin size-14 border-4 border-t-transparent border-white rounded-full" />
                <span className="text-neutral-100">Loading preview...</span>
              </div>
            </div>
          ) : (
            <PreviewPlayer
              clips={videoClips}
              assets={projectAssets}
              currentTime={currentTime}
              onTimeUpdate={handleSeek}
              playbackState={playbackState}
              onPlayPause={handlePlayPause}
              scrubTime={scrubTime}
            />
          )}
        </div>
        <div className="border-t border-neutral-500 h-auto">
          {isRefreshing ? (
            <div className="w-full h-44 p-4">
              <div className="flex flex-col gap-4 items-center justify-center w-full h-full bg-neutral-800 animate-pulse rounded-lg">
                <div className="animate-spin size-10 border-4 border-t-transparent border-white rounded-full" />
                <span className="text-neutral-100">Loading timeline...</span>
              </div>
            </div>
          ) : (
            <Timeline
              project={project}
              clips={videoClips.sort((a, b) => a.position - b.position)}
              setClips={setProjectClips}
              assets={projectAssets}
              currentTime={currentTime}
              duration={totalDuration}
              onSeek={handleSeek}
              playbackState={playbackState}
              setPlaybackState={setPlaybackState}
              onClipSelection={handleClipSelection}
              scrubTime={scrubTime}
              setScrubTime={setScrubTime}
            />
          )}
        </div>
        <ProcessingStatus project={project} folder={folder} />
      </div>
    )
  );
}
