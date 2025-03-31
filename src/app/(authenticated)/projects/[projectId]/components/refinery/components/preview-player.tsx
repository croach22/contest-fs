"use client";

import type React from "react";

import { type FC, useRef, useEffect, useState, useCallback } from "react";
import { PlaybackSource, PlaybackState } from "@/enums/playback";
import type { Asset } from "@/types/asset";
import { Button } from "@/components/ui/button";
import {
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Volume2,
  Volume1,
  VolumeX,
} from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { ProjectClip } from "@/types/project";

function getAssetUrl(assetId: number, assets: Asset[]): string {
  const found = assets.find((a) => a.id === assetId);
  return found?.variants?.full?.video_url ?? "";
}

interface PreviewPlayerProps {
  clips: ProjectClip[];
  assets: Asset[];
  currentTime: number;
  onTimeUpdate: (time: number) => void;
  playbackState: PlaybackState;
  onPlayPause: () => void;
  onNextClip: () => void;
  onPreviousClip: () => void;
  selectedClip: ProjectClip | null;
}

const PreviewPlayer: FC<PreviewPlayerProps> = ({
  clips,
  assets,
  currentTime,
  onTimeUpdate,
  playbackState,
  onPlayPause,
  onNextClip,
  onPreviousClip,
  selectedClip,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const nextVideoRef = useRef<HTMLVideoElement>(null);
  const [volume, setVolume] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const lastTimeUpdateRef = useRef(0);

  const totalDuration =
    playbackState.source === PlaybackSource.PREVIEW && selectedClip
      ? selectedClip.end_time
      : clips.reduce((acc, clip) => acc + (clip.end_time - clip.start_time), 0);

  // Get current and next clips
  const currentClip =
    selectedClip && playbackState.source === PlaybackSource.PREVIEW
      ? selectedClip
      : clips[currentIndex];

  const nextClip = clips[currentIndex + 1];

  useEffect(() => {
    if (!clips[currentIndex] && clips.length > 0) {
      setCurrentIndex(0);
    }
  }, [clips, currentIndex]);

  // Get URLs
  const currentUrl = currentClip
    ? getAssetUrl(currentClip.asset_id, assets)
    : null;
  const nextUrl = nextClip ? getAssetUrl(nextClip.asset_id, assets) : null;

  // Handle volume change without triggering time updates
  const handleVolumeChange = useCallback((value: number) => {
    if (!videoRef.current) return;
    const newVolume = value / 100;
    videoRef.current.volume = newVolume;
    setVolume(newVolume);
  }, []);

  // Setup video when clip changes
  useEffect(() => {
    if (!videoRef.current || !currentClip || !currentUrl) return;

    const video = videoRef.current;
    setIsLoading(true);

    const handleCanPlay = () => {
      setIsLoading(false);
      if (playbackState.isPlaying) {
        video.play().catch(console.warn);
      }
    };

    video.addEventListener("canplay", handleCanPlay);

    // Only update src if it changed
    if (video.src !== currentUrl) {
      video.src = currentUrl;
      video.load();
    }

    video.volume = volume;
    video.currentTime = currentClip.start_time;

    // Preload next clip
    if (nextVideoRef.current && nextUrl) {
      nextVideoRef.current.src = nextUrl;
      nextVideoRef.current.preload = "auto";
    }

    return () => {
      video.removeEventListener("canplay", handleCanPlay);
    };
  }, [currentClip, currentUrl, nextUrl, volume, playbackState]);

  // Handle play/pause
  useEffect(() => {
    if (!videoRef.current || isLoading) return;

    if (playbackState.isPlaying) {
      videoRef.current.play().catch(console.warn);
    } else {
      videoRef.current.pause();
    }
  }, [playbackState, isLoading]);

  // Update video time when currentTime prop changes
  useEffect(() => {
    if (!videoRef.current || !currentClip || isLoading) return;

    // Find which clip contains the current time
    let accumulatedTime = 0;
    let targetClip = 0;
    let timeInClip = currentTime;

    for (let i = 0; i < clips.length; i++) {
      const clipDuration = clips[i].end_time - clips[i].start_time;
      if (accumulatedTime + clipDuration > currentTime) {
        targetClip = i;
        timeInClip = currentTime - accumulatedTime + clips[i].start_time;
        break;
      }
      accumulatedTime += clipDuration;
    }

    if (accumulatedTime >= totalDuration) {
      onTimeUpdate(totalDuration);
      videoRef.current.pause();
      return;
    }

    // Switch clip if needed
    if (targetClip !== currentIndex) {
      setCurrentIndex(targetClip);
    } else {
      // Only update if time has changed significantly
      const timeDiff = Math.abs(videoRef.current.currentTime - timeInClip);
      if (timeDiff > 0.1) {
        videoRef.current.currentTime = timeInClip;
      }
    }
  }, [
    currentTime,
    clips,
    currentIndex,
    currentClip,
    isLoading,
    totalDuration,
    onTimeUpdate,
  ]);

  // Handle time updates with throttling
  const handleTimeUpdate = useCallback(
    (e: React.SyntheticEvent<HTMLVideoElement>) => {
      if (isLoading) return;

      const now = Date.now();
      if (now - lastTimeUpdateRef.current < 250) return; // Throttle to 4 updates per second
      lastTimeUpdateRef.current = now;

      const video = e.currentTarget;
      let globalTime = 0;
      for (let i = 0; i < currentIndex; i++) {
        globalTime += clips[i].end_time - clips[i].start_time;
      }
      globalTime += video.currentTime - currentClip.start_time;
      onTimeUpdate(globalTime);
    },
    [clips, currentIndex, currentClip, isLoading, onTimeUpdate],
  );

  if (!currentUrl) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-neutral-900 text-neutral-400">
        No timeline or finished playback.
      </div>
    );
  }

  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  // Format time display
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="w-full h-full flex flex-col bg-neutral-900 overflow-hidden">
      {/* Video display */}
      <div className="flex-1 flex items-center justify-center bg-neutral-950 relative overflow-hidden">
        <video
          ref={videoRef}
          className="w-full h-full object-contain"
          onTimeUpdate={handleTimeUpdate}
        />
        {/* Hidden preload video */}
        <video ref={nextVideoRef} className="hidden" preload="auto" />
      </div>

      {/* Controls */}
      <div className="p-4 bg-neutral-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleVolumeChange(volume === 0 ? 100 : 0)}
            >
              <VolumeIcon className="h-4 w-4" />
            </Button>
            <Slider
              value={[volume * 100]}
              max={100}
              className="w-24 [&_[role=slider]]:bg-white [&_[role=slider]]:border-white [&_[role=track]]:bg-neutral-600 [&_[role=range]]:bg-white"
              onValueChange={([value]) => handleVolumeChange(value)}
            />
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={onPreviousClip}
              disabled={
                currentIndex === 0 ||
                playbackState.source === PlaybackSource.PREVIEW
              }
            >
              <SkipBack className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={onPlayPause}
              disabled={isLoading}
            >
              {playbackState.isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={onNextClip}
              disabled={
                currentIndex === clips.length - 1 ||
                playbackState.source === PlaybackSource.PREVIEW
              }
            >
              <SkipForward className="h-4 w-4" />
            </Button>
          </div>

          <div className="text-sm text-neutral-400">
            {formatTime(currentTime)} / {formatTime(totalDuration)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PreviewPlayer;
