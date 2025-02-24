"use client"

import { type FC, useRef, useEffect, useState } from "react"
import type { Asset } from "@/types/asset"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { SkipBack, SkipForward, Play, Pause, Volume2, Volume1, VolumeX } from "lucide-react"
import { Clip } from '../types/clip'

function getAssetUrl(assetId: number, assets: Asset[]): string {
  const found = assets.find((a) => a.id === assetId)
  return found?.variants?.full?.video_url ?? ""
}

interface PreviewPlayerProps {
  clips: Clip[]
  assets: Asset[]
}

const PreviewPlayer: FC<PreviewPlayerProps> = ({ clips, assets }) => {
  // Refs
  const videoRef = useRef<HTMLVideoElement>(null)
  const nextVideoRef = useRef<HTMLVideoElement>(null)

  // State
  const [currentIndex, setCurrentIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(1)
  const [progress, setProgress] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)

  // Get current and next clips
  const currentClip = clips[currentIndex]
  const nextClip = clips[currentIndex + 1]

  // Get URLs
  const currentUrl = currentClip ? getAssetUrl(currentClip.assetId, assets) : null
  const nextUrl = nextClip ? getAssetUrl(nextClip.assetId, assets) : null

  // Calculate total duration
  const totalDuration = clips.reduce((acc, clip) => acc + (clip.end - clip.start), 0)

  // Handle play/pause
  const togglePlay = () => {
    if (!videoRef.current) return

    if (playing) {
      videoRef.current.pause()
    } else {
      // Ensure we keep the current position when resuming
      const currentPosition = videoRef.current.currentTime
      videoRef.current
        .play()
        .then(() => {
          if (videoRef.current) {
            videoRef.current.currentTime = currentPosition
          }
        })
        .catch(console.warn)
    }
    setPlaying(!playing)
  }

  // Handle time update
  const handleTimeUpdate = () => {
    if (!videoRef.current || !currentClip) return

    const video = videoRef.current
    const currentVideoTime = video.currentTime

    // Calculate global time
    let globalTime = 0
    for (let i = 0; i < currentIndex; i++) {
      globalTime += clips[i].end - clips[i].start
    }
    globalTime += currentVideoTime - currentClip.start

    setCurrentTime(globalTime)
    setProgress((globalTime / totalDuration) * 100)

    // Check if we need to switch to next clip
    if (currentVideoTime >= currentClip.end) {
      handleNextClip()
    }
  }

  // Handle seeking
  const handleSeek = (value: number) => {
    const targetTime = (value / 100) * totalDuration
    let accumulatedTime = 0
    let targetClip = 0

    // Find target clip
    for (let i = 0; i < clips.length; i++) {
      const clipDuration = clips[i].end - clips[i].start
      if (accumulatedTime + clipDuration > targetTime) {
        targetClip = i
        break
      }
      accumulatedTime += clipDuration
    }

    // Switch to target clip if different
    if (targetClip !== currentIndex) {
      setCurrentIndex(targetClip)
    }

    // Seek in video
    if (videoRef.current) {
      const clipStartTime = clips[targetClip].start
      const timeInClip = targetTime - accumulatedTime + clipStartTime
      videoRef.current.currentTime = timeInClip
    }
  }

  // Handle next clip
  const handleNextClip = () => {
    if (currentIndex >= clips.length - 1) {
      setPlaying(false)
      return
    }

    setCurrentIndex((prev) => prev + 1)
  }

  // Handle previous clip
  const handlePreviousClip = () => {
    if (currentIndex <= 0) return
    setCurrentIndex((prev) => prev - 1)
  }

  // Handle volume change
  const handleVolumeChange = (value: number) => {
    if (!videoRef.current) return
    const newVolume = value / 100
    videoRef.current.volume = newVolume
    setVolume(newVolume)
  }

  // Format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  // Setup video when clip changes
  useEffect(() => {
    if (!videoRef.current || !currentClip || !currentUrl) return

    const video = videoRef.current

    // Only update src if it changed
    if (video.src !== currentUrl) {
      video.src = currentUrl
      video.currentTime = currentClip.start
    }

    // Update volume separately
    video.volume = volume

    if (playing) {
      video.play().catch(console.warn)
    }

    // Preload next clip
    if (nextVideoRef.current && nextUrl) {
      nextVideoRef.current.src = nextUrl
      nextVideoRef.current.preload = "auto"
    }
  }, [currentClip, currentUrl, nextUrl, playing, volume])

  if (!currentUrl || currentIndex >= clips.length) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-neutral-900 text-neutral-400">
        No timeline or finished playback.
      </div>
    )
  }

  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2

  return (
    <div className="w-full h-full flex flex-col bg-neutral-900 overflow-hidden">
      {/* Video display */}
      <div className="flex-1 flex items-center justify-center bg-neutral-950 relative overflow-hidden">
        <video
          ref={videoRef}
          className="w-full h-full object-contain"
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleNextClip}
        />
        {/* Hidden preload video */}
        <video ref={nextVideoRef} className="hidden" preload="auto" />
      </div>

      {/* Controls */}
      <div className="p-4 bg-neutral-900">
        {/* Progress slider */}
        <Slider
          value={[progress]}
          max={100}
          step={0.1}
          onValueChange={([value]) => handleSeek(value)}
          className="mb-4 [&_[role=slider]]:bg-white [&_[role=slider]]:border-white [&_[role=track]]:bg-neutral-600 [&_[role=range]]:bg-white"
        />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={handlePreviousClip} disabled={currentIndex === 0}>
              <SkipBack className="h-4 w-4" />
            </Button>

            <Button variant="ghost" size="icon" onClick={togglePlay}>
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </Button>

            <Button variant="ghost" size="icon" onClick={handleNextClip} disabled={currentIndex === clips.length - 1}>
              <SkipForward className="h-4 w-4" />
            </Button>

            <div className="flex items-center gap-2 ml-4">
              <Button variant="ghost" size="icon" onClick={() => handleVolumeChange(volume === 0 ? 100 : 0)}>
                <VolumeIcon className="h-4 w-4" />
              </Button>
              {/* Volume slider */}
              <Slider
                value={[volume * 100]}
                max={100}
                className="w-24 [&_[role=slider]]:bg-white [&_[role=slider]]:border-white [&_[role=track]]:bg-neutral-600 [&_[role=range]]:bg-white"
                onValueChange={([value]) => handleVolumeChange(value)}
              />
            </div>
          </div>

          <div className="text-sm text-neutral-400">
            {formatTime(currentTime)} / {formatTime(totalDuration)}
          </div>
        </div>
      </div>
    </div>
  )
}

export default PreviewPlayer

