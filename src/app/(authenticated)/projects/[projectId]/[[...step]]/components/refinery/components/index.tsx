"use client";

import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import Timeline from "./timeline";
import PreviewPlayer from "./preview-player";
import ActionPanel from "./action-panel";
import type { Project, ProjectClip } from "@/types/project";
import type { Album } from "@/types/album";
import type { Asset } from "@/types/asset";
import projectsService from "@/services/projects.service";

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

  // Calculate total duration
  const totalDuration = useMemo(() => {
    return project.project_clips.reduce(
      (acc, clip) => acc + (clip.end_time - clip.start_time),
      0,
    );
  }, [project.project_clips]);

  const handleClipSelection = (clip: ProjectClip | null) => {
    setSelectedClip(clip);
  };

  // Playback controls
  const handlePlayPause = useCallback(() => {
    setPlaybackState((prevState) => !prevState);
  }, []);

  const handleSeek = useCallback((time: number) => {
    console.log("seek", time);

    setCurrentTime(time);
  }, []);

  const handleNextClip = useCallback(() => {
    let accumulatedTime = 0;
    for (const element of project.project_clips) {
      const clipDuration = element.end_time - element.start_time;
      if (accumulatedTime + clipDuration > currentTime) {
        const nextClipStart = accumulatedTime + clipDuration;
        if (nextClipStart < totalDuration) {
          setCurrentTime(nextClipStart);
        }
        break;
      }
      accumulatedTime += clipDuration;
    }
  }, [project.project_clips, currentTime, totalDuration]);

  const setProjectClips = (newClips: ProjectClip[]) => {
    setProject({ ...project, project_clips: newClips });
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
    projectsService
      .updateProject(project.id, { project_clips: clips })
      .then((updatedProject) => {
        if (updatedProject) {
          setProject(updatedProject);
        }
      });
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

  const handlePreviousClip = useCallback(() => {
    let accumulatedTime = 0;
    for (let i = 0; i < project.project_clips.length; i++) {
      const clipDuration =
        project.project_clips[i].end_time - project.project_clips[i].start_time;
      if (accumulatedTime + clipDuration > currentTime) {
        if (i > 0) {
          const updatedTime =
            accumulatedTime -
            (project.project_clips[i - 1].end_time -
              project.project_clips[i - 1].start_time);
          setCurrentTime(updatedTime);
        } else {
          setCurrentTime(0);
        }
        break;
      }
      accumulatedTime += clipDuration;
    }
  }, [project.project_clips, currentTime]);

  return (
    hasWindow && (
      <div className="flex flex-col h-full w-full border-l border-neutral-500 bg-neutral-900 overflow-hidden">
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
            />
          </div>
          <div className="w-1/3 overflow-hidden">
            <PreviewPlayer
              clips={project.project_clips}
              assets={projectAssets}
              currentTime={currentTime}
              onTimeUpdate={handleSeek}
              playbackState={playbackState}
              onPlayPause={handlePlayPause}
              onNextClip={handleNextClip}
              onPreviousClip={handlePreviousClip}
              scrubTime={scrubTime}
            />
          </div>
        </div>
        <div className="border-t border-neutral-500 h-auto">
          <Timeline
            project={project}
            clips={project.project_clips.sort(
              (a, b) => a.position - b.position,
            )}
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
        </div>
      </div>
    )
  );
}
