"use client"

import { type FC, useRef, useEffect, useState } from "react"
import type { Asset } from "@/types/asset"
import { Button } from "@/components/ui/button"
import { Play, Pause, Volume2, Maximize2 } from "lucide-react"
import { Slider } from "@/components/ui/slider"
import { ProjectClip } from '@/types/project'

function getAssetUrl(assetId: number, assets: Asset[]): string {
  const found = assets.find((a) => a.id === assetId)
  return found?.variants?.hls?.full?.video_url ?? ""
}

interface OutlinePlayerProps {
  clips: ProjectClip[]
  assets: Asset[]
}

const OutlinePlayer: FC<OutlinePlayerProps> = ({ clips, assets }) => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(1)
  const [currentClipIndex, setCurrentClipIndex] = useState(0)

  const currentClip = clips[currentClipIndex]
  const currentUrl = currentClip ? getAssetUrl(currentClip.asset_id, assets) : null

  // Handle play/pause
  const togglePlay = () => {
    if (!videoRef.current) return
    if (playing) {
      videoRef.current.pause()
    } else {
      videoRef.current.play()
    }
    setPlaying(!playing)
  }

  // Setup video when clip changes
  useEffect(() => {
    if (!videoRef.current || !currentClip || !currentUrl) return

    const video = videoRef.current
    video.src = currentUrl
    video.currentTime = currentClip.start_time
    video.volume = volume

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime)
      // Switch to next clip if available
      if (video.currentTime >= currentClip.end_time && currentClipIndex < clips.length - 1) {
        setCurrentClipIndex((prev) => prev + 1)
      }
    }

    const handleDurationChange = () => {
      setDuration(video.duration)
    }

    const handleEnded = () => {
      if (currentClipIndex < clips.length - 1) {
        setCurrentClipIndex((prev) => prev + 1)
      } else {
        setPlaying(false)
      }
    }

    video.addEventListener("timeupdate", handleTimeUpdate)
    video.addEventListener("durationchange", handleDurationChange)
    video.addEventListener("ended", handleEnded)

    return () => {
      video.removeEventListener("timeupdate", handleTimeUpdate)
      video.removeEventListener("durationchange", handleDurationChange)
      video.removeEventListener("ended", handleEnded)
    }
  }, [currentClip, currentUrl, volume, currentClipIndex, clips.length])

  // Handle seeking
  const handleSeek = ([value]: number[]) => {
    if (!videoRef.current || !currentClip) return
    const newTime = (value / 100) * (currentClip.end_time - currentClip.start_time) + currentClip.start_time
    videoRef.current.currentTime = newTime
  }

  // Handle volume change
  const handleVolumeChange = ([value]: number[]) => {
    if (!videoRef.current) return
    const newVolume = value / 100
    videoRef.current.volume = newVolume
    setVolume(newVolume)
  }

  if (!currentUrl || clips.length === 0) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-neutral-900 text-neutral-400">
        No video available
      </div>
    )
  }

  const progress = currentClip ? ((currentTime - currentClip.start_time) / (currentClip.end_time - currentClip.start_time)) * 100 : 0

  return (
    <div className="relative aspect-video bg-black group">
      <video ref={videoRef} className="w-full h-full" />

      {/* Overlay controls */}
      <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-black/50 via-transparent to-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
        {/* Top controls */}
        <div className="p-4">
          <Button variant="ghost" size="icon" className="text-white hover:bg-white/20">
            <Maximize2 className="h-5 w-5" />
          </Button>
        </div>

        {/* Center play button */}
        <div className="absolute inset-0 flex items-center justify-center">
          <Button variant="ghost" size="icon" className="h-12 w-12 text-white hover:bg-white/20" onClick={togglePlay}>
            {playing ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6" />}
          </Button>
        </div>

        {/* Bottom controls */}
        <div className="p-4 space-y-2">
          {/* Progress bar */}
          <Slider
            value={[progress]}
            max={100}
            step={0.1}
            className="w-full [&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:border-white"
            onValueChange={handleSeek}
          />

          {/* Bottom row */}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20">
              <Volume2 className="h-5 w-5" />
            </Button>
            <Slider value={[volume * 100]} max={100} className="w-20" onValueChange={handleVolumeChange} />
            <div className="ml-auto text-xs text-white">
              {Math.floor(currentTime / 60)}:
              {Math.floor(currentTime % 60)
                .toString()
                .padStart(2, "0")}{" "}
              /{Math.floor(duration / 60)}:
              {Math.floor(duration % 60)
                .toString()
                .padStart(2, "0")}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OutlinePlayer

