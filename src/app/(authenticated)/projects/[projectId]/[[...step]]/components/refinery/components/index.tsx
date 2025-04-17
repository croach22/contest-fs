"use client";

import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import Timeline from "./timeline";
import PreviewPlayer from "./preview-player";
import ActionPanel from "./action-panel";
import { PlaybackState, PlaybackSource } from "@/enums/playback";
import type { Project, ProjectClip } from "@/types/project";
import type { Album } from "@/types/album";
import type { Asset } from "@/types/asset";
import { useUploadContext } from "@/context/upload.context";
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
  const autosaveTimeout = useRef<NodeJS.Timeout | null>(null);
  const [currentPlaybackTime, setCurrentPlaybackTime] = useState(0);
  const [currentTimelineTime, setCurrentTimelineTime] = useState(0);
  const [playbackState, setPlaybackState] = useState<PlaybackState>({
    source: PlaybackSource.TIMELINE,
    isPlaying: false,
  });

  const [selectedClip, setSelectedClip] = useState<ProjectClip | null>(null);
  const { setVisible } = useUploadContext();

  useEffect(() => {
    setVisible(false);
  }, [setVisible]);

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

  const handleClipSelection = useCallback(
    (clip: ProjectClip | null) => {
      setSelectedClip(clip);
      if (playbackState.source === PlaybackSource.PREVIEW) {
        setCurrentPlaybackTime(0);
      } else {
        setCurrentPlaybackTime(currentTimelineTime);
      }
    },
    [currentTimelineTime, playbackState.source],
  );

  // Playback controls
  const handlePlayPause = useCallback(() => {
    setPlaybackState((prevState) => ({
      source: prevState.source,
      isPlaying: !prevState.isPlaying,
    }));
  }, []);

  const handleTimeUpdate = useCallback(
    (time: number) => {
      setCurrentPlaybackTime(time);
      if (playbackState.source === PlaybackSource.TIMELINE) {
        setCurrentTimelineTime(time);
      }
    },
    [playbackState.source],
  );

  const handleSeek = useCallback(
    (time: number) => {
      setCurrentPlaybackTime(time);
      if (playbackState.source === PlaybackSource.TIMELINE) {
        setCurrentTimelineTime(time);
      }
    },
    [playbackState],
  );

  const handleNextClip = useCallback(() => {
    let accumulatedTime = 0;
    for (const element of project.project_clips) {
      const clipDuration = element.end_time - element.start_time;
      if (accumulatedTime + clipDuration > currentTimelineTime) {
        const nextClipStart = accumulatedTime + clipDuration;
        if (nextClipStart < totalDuration) {
          setCurrentPlaybackTime(nextClipStart);
          setCurrentTimelineTime(nextClipStart);
        }
        break;
      }
      accumulatedTime += clipDuration;
    }
  }, [project.project_clips, currentTimelineTime, totalDuration]);

  const setProjectClips = (newClips: ProjectClip[]) => {
    setProject({ ...project, project_clips: newClips });
    resetAutosaveTimer(newClips);
  };

  const resetAutosaveTimer = useCallback((clips: ProjectClip[]) => {
    if (autosaveTimeout.current) {
      clearTimeout(autosaveTimeout.current);
    }
    autosaveTimeout.current = setTimeout(() => autosave(clips), 10_000);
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
      if (accumulatedTime + clipDuration > currentTimelineTime) {
        if (i > 0) {
          const updatedTime =
            accumulatedTime -
            (project.project_clips[i - 1].end_time -
              project.project_clips[i - 1].start_time);
          setCurrentPlaybackTime(updatedTime);
          setCurrentTimelineTime(updatedTime);
        } else {
          setCurrentPlaybackTime(0);
          setCurrentTimelineTime(0);
        }
        break;
      }
      accumulatedTime += clipDuration;
    }
  }, [project.project_clips, currentTimelineTime]);

  return (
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
            onAddToTimeline={handleClipSelection}
          />
        </div>
        <div className="w-1/3 overflow-hidden">
          <PreviewPlayer
            clips={project.project_clips}
            assets={projectAssets}
            currentTime={currentPlaybackTime}
            onTimeUpdate={handleTimeUpdate}
            playbackState={playbackState}
            onPlayPause={handlePlayPause}
            setClips={setProjectClips}
            onNextClip={handleNextClip}
            onPreviousClip={handlePreviousClip}
            selectedClip={selectedClip}
          />
        </div>
      </div>
      <div className="border-t border-neutral-500 h-auto">
        <Timeline
          project={project}
          clips={project.project_clips.sort((a, b) => a.position - b.position)}
          setClips={setProjectClips}
          assets={projectAssets}
          currentTime={currentTimelineTime}
          duration={totalDuration}
          onSeek={handleSeek}
          playbackState={playbackState}
          onClipSelection={handleClipSelection}
          setPlaybackState={setPlaybackState}
        />
      </div>
    </div>
  );
}
