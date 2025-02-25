"use client"

import { useMemo, useState, useCallback } from "react"
import Timeline from "./timeline"
import VideoLibrary from "./video-library"
import PreviewPlayer from "./preview-player"
import type { Clip } from "../types/clip"
import type { Project } from "@/types/project"
import type { Album } from "@/types/album"
import type { Asset } from "@/types/asset"
import { useUploadContext } from '@/context/upload.context'

interface RefineryProps {
  project: Project
  setProject: (project: Project) => void
  folder: Album
  setFolder: (folder: Album) => void
}

export default function RefineryPage({ project, setProject, folder, setFolder }: Readonly<RefineryProps>) {
  // Timeline clips

  const { setVisible } = useUploadContext();
  setVisible(true);
  const [clips, setClips] = useState<Clip[]>([])

  // Playback state
  const [currentTime, setCurrentTime] = useState(0)
  const [playing, setPlaying] = useState(false)

  const projectAssets = useMemo(() => {
    const folderAssets = folder.photos ?? []
    const projectAssets =
      project.project_assets?.map((asset) => asset.photos).filter((v): v is Asset => v !== undefined) ?? []
    return [...folderAssets, ...projectAssets]
  }, [project.project_assets, folder.photos])

  // Calculate total duration
  const totalDuration = useMemo(() => {
    return clips.reduce((acc, clip) => acc + (clip.end - clip.start), 0)
  }, [clips])

  // Playback controls
  const handlePlayPause = useCallback(() => {
    setPlaying((prev) => !prev)
  }, [])

  const handleTimeUpdate = useCallback((time: number) => {
    setCurrentTime(time)
  }, [])

  const handleSeek = useCallback((time: number) => {
    setCurrentTime(time)
  }, [])

  const handleNextClip = useCallback(() => {
    let accumulatedTime = 0
    for (const element of clips) {
      const clipDuration = element.end - element.start
      if (accumulatedTime + clipDuration > currentTime) {
        const nextClipStart = accumulatedTime + clipDuration
        if (nextClipStart < totalDuration) {
          setCurrentTime(nextClipStart)
        }
        break
      }
      accumulatedTime += clipDuration
    }
  }, [clips, currentTime, totalDuration])

  const handlePreviousClip = useCallback(() => {
    let accumulatedTime = 0
    for (let i = 0; i < clips.length; i++) {
      const clipDuration = clips[i].end - clips[i].start
      if (accumulatedTime + clipDuration > currentTime) {
        if (i > 0) {
          setCurrentTime(accumulatedTime - (clips[i - 1].end - clips[i - 1].start))
        } else {
          setCurrentTime(0)
        }
        break
      }
      accumulatedTime += clipDuration
    }
  }, [clips, currentTime])

  return (
    <div className="grid grid-rows-2 h-full w-full border-l border-neutral-500 bg-neutral-900">
      <div className="grid grid-cols-2 min-h-0">
        <div className="border-r border-neutral-500 overflow-hidden">
          <VideoLibrary
            project={project}
            setProject={setProject}
            folder={folder}
            setFolder={setFolder}
          />
        </div>
        <div className="overflow-hidden">
          <PreviewPlayer
            clips={clips}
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
      <div className="h-72 border-t border-neutral-500">
        <Timeline
          clips={clips}
          setClips={setClips}
          assets={projectAssets}
          currentTime={currentTime}
          duration={totalDuration}
          onSeek={handleSeek}
          playing={playing}
        />
      </div>
    </div>
  )
}

