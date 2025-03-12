"use client";

import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import Timeline from "./timeline";
import VideoLibrary from "./video-library";
import PreviewPlayer from "./preview-player";
import type { Project, ProjectClip } from "@/types/project";
import type { Album } from "@/types/album";
import type { Asset } from "@/types/asset";
import { useUploadContext } from "@/context/upload.context";
import projectsService from "@/services/projects.service";
import { Icon } from "@iconify/react/dist/iconify.js";

interface RefineryProps {
  project: Project;
  setProject: (project: Project) => void;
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
  const [currentTime, setCurrentTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const { setVisible } = useUploadContext();
  const [activeTab, setActiveTab] = useState<'project-media' | 'alternate-takes'>('project-media');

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

  // Playback controls
  const handlePlayPause = useCallback(() => {
    setPlaying((prev) => !prev);
  }, []);

  const handleTimeUpdate = useCallback((time: number) => {
    setCurrentTime(time);
  }, []);

  const handleSeek = useCallback((time: number) => {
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
    console.log("Setting project clips...", newClips);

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
    console.log("Autosaving project clips...", clips);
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
      if (accumulatedTime + clipDuration > currentTime) {
        if (i > 0) {
          setCurrentTime(
            accumulatedTime -
              (project.project_clips[i - 1].end_time -
                project.project_clips[i - 1].start_time),
          );
        } else {
          setCurrentTime(0);
        }
        break;
      }
      accumulatedTime += clipDuration;
    }
  }, [project.project_clips, currentTime]);

  return (
    <div className="flex flex-col h-full w-full border-l border-neutral-500 bg-black overflow-hidden">
      <div className="flex-grow grid grid-cols-3 min-h-0 overflow-hidden">
        <div className="col-span-2 flex border-r border-neutral-500 overflow-hidden">
          {/* Tab Navigation */}
          <div className="w-48 border-r border-neutral-500 flex flex-col p-3 space-y-2">
            <button 
              className={`w-full py-2.5 px-3 flex items-center gap-3 rounded-md ${
                activeTab === 'project-media' 
                  ? 'bg-neutral-700' 
                  : 'bg-black hover:bg-neutral-700'
              }`}
              onClick={() => setActiveTab('project-media')}
            >
              <Icon
                icon="bi:camera-video"
                className="text-neutral-200 size-5 flex-shrink-0"
              />
              <span className="text-neutral-200 text-sm font-medium">Project Media</span>
            </button>
            <button 
              className={`w-full py-2.5 px-3 flex items-center gap-3 rounded-md ${
                activeTab === 'alternate-takes' 
                  ? 'bg-neutral-700' 
                  : 'bg-black hover:bg-neutral-700'
              }`}
              onClick={() => setActiveTab('alternate-takes')}
            >
              <Icon
                icon="bi:layers"
                className="text-neutral-200 size-5 flex-shrink-0"
              />
              <span className="text-neutral-200 text-sm font-medium">Alternate Takes</span>
            </button>
          </div>
          
          {/* Tab Content */}
          <div className="flex-1 overflow-auto">
            {activeTab === 'project-media' && (
              <VideoLibrary
                project={project}
                setProject={setProject}
                folder={folder}
                setFolder={setFolder}
              />
            )}
            {activeTab === 'alternate-takes' && (
              <div className="p-4 text-white">
                <h2 className="text-lg font-medium mb-4">Alternate Takes</h2>
                <p className="text-neutral-400 text-sm">No alternate takes available for this project.</p>
              </div>
            )}
          </div>
        </div>
        <div className="overflow-hidden">
          <PreviewPlayer
            clips={project.project_clips}
            assets={projectAssets}
            currentTime={currentTime}
            onTimeUpdate={handleTimeUpdate}
            playing={playing}
            onPlayPause={handlePlayPause}
            onNextClip={handleNextClip}
            onPreviousClip={handlePreviousClip}
          />
        </div>
      </div>
      <div className="border-t border-neutral-500 h-auto">
        <Timeline
          clips={project.project_clips.sort((a, b) => a.position - b.position)}
          setClips={setProjectClips}
          assets={projectAssets}
          currentTime={currentTime}
          duration={totalDuration}
          onSeek={handleSeek}
          playing={playing}
        />
      </div>
    </div>
  );
}
