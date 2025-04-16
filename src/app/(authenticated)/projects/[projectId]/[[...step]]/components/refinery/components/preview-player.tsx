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
import { getAssetUrl } from "@/lib/utils";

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
  setClips: (newClips: ProjectClip[]) => void;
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
  // Track which video element is active
  const [activeVideo, setActiveVideo] = useState<"main" | "next">("main");
  // Track if we're transitioning between clips
  const isTransitioningRef = useRef(false);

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

  // Helper to get the active and preload video elements
  const getActiveVideoEl = useCallback(() => {
    return activeVideo === "main" ? videoRef.current : nextVideoRef.current;
  }, [activeVideo]);

  const getPreloadVideoEl = useCallback(() => {
    return activeVideo === "main" ? nextVideoRef.current : videoRef.current;
  }, [activeVideo]);

  // Handle volume change
  const handleVolumeChange = useCallback((value: number) => {
    const newVolume = value / 100;
    // Apply volume to both videos
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
    }
    if (nextVideoRef.current) {
      nextVideoRef.current.volume = newVolume;
    }
    setVolume(newVolume);
  }, []);

  // Transition between clips smoothly
  const transitionToNextClip = useCallback(() => {
    if (!nextClip || isTransitioningRef.current) return;

    isTransitioningRef.current = true;

    const currentVideoEl = getActiveVideoEl();
    const nextVideoEl = getPreloadVideoEl();

    if (!currentVideoEl || !nextVideoEl) return;

    // Make sure next video is ready
    if (nextVideoEl.readyState < 3) {
      // HAVE_FUTURE_DATA = 3
      // If not ready, set it up
      nextVideoEl.src = nextUrl || "";
      nextVideoEl.currentTime = nextClip.start_time;
      nextVideoEl.volume = volume;
      nextVideoEl.load();

      // Wait for canplay before transitioning
      const handleCanPlay = () => {
        performTransition();
        nextVideoEl.removeEventListener("canplay", handleCanPlay);
      };

      nextVideoEl.addEventListener("canplay", handleCanPlay);
      return;
    }

    performTransition();

    function performTransition() {
      // Fade out current video
      if (currentVideoEl) {
        currentVideoEl.style.opacity = "0";
      }

      // Fade in next video
      if (nextVideoEl) {
        nextVideoEl.style.opacity = "1";

        // Start playing the next video if currently playing
        if (playbackState.isPlaying) {
          nextVideoEl.play().catch(console.warn);
        }
      }

      // Update state after transition
      setCurrentIndex((prevIndex) => prevIndex + 1);
      setActiveVideo(activeVideo === "main" ? "next" : "main");

      // Reset transition flag after a short delay
      setTimeout(() => {
        isTransitioningRef.current = false;
      }, 250);
    }
  }, [
    nextClip,
    nextUrl,
    volume,
    playbackState.isPlaying,
    getActiveVideoEl,
    getPreloadVideoEl,
    activeVideo,
  ]);

  // Setup video when clip changes
  useEffect(() => {
    if (!currentClip || !currentUrl) return;

    const currentVideoEl = getActiveVideoEl();
    const nextVideoEl = getPreloadVideoEl();

    if (!currentVideoEl) return;

    setIsLoading(true);

    const handleCanPlay = () => {
      setIsLoading(false);
      if (playbackState.isPlaying) {
        currentVideoEl.play().catch(console.warn);
      }
    };

    currentVideoEl.addEventListener("canplay", handleCanPlay);

    // Only update src if it changed
    if (currentVideoEl.src !== currentUrl) {
      currentVideoEl.src = currentUrl;
      currentVideoEl.load();
    }

    currentVideoEl.volume = volume;
    currentVideoEl.currentTime = currentClip.start_time;

    // Setup styles for smooth transitions
    currentVideoEl.style.opacity = "1";
    currentVideoEl.style.transition = "opacity 200ms ease-in-out";

    if (nextVideoEl) {
      nextVideoEl.style.opacity = "0";
      nextVideoEl.style.transition = "opacity 200ms ease-in-out";

      // Preload next clip
      if (nextUrl && nextClip) {
        nextVideoEl.src = nextUrl;
        nextVideoEl.currentTime = nextClip.start_time;
        nextVideoEl.volume = volume;
        nextVideoEl.load();
      }
    }

    return () => {
      if (currentVideoEl) {
        currentVideoEl.removeEventListener("canplay", handleCanPlay);
      }
    };
  }, [
    currentClip,
    currentUrl,
    nextUrl,
    nextClip,
    volume,
    playbackState.isPlaying,
    getActiveVideoEl,
    getPreloadVideoEl,
  ]);

  // Handle play/pause
  useEffect(() => {
    const videoEl = getActiveVideoEl();
    if (!videoEl || isLoading) return;

    if (playbackState.isPlaying) {
      videoEl.play().catch(console.warn);
    } else {
      videoEl.pause();
    }
  }, [playbackState, isLoading, getActiveVideoEl]);

  // Update video time when currentTime prop changes
  useEffect(() => {
    if (!currentClip || isLoading || isTransitioningRef.current) return;

    const videoEl = getActiveVideoEl();
    if (!videoEl) return;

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
      videoEl.pause();
      return;
    }

    // Switch clip if needed
    if (targetClip !== currentIndex) {
      setCurrentIndex(targetClip);
    } else {
      // Only update if time has changed significantly
      const timeDiff = Math.abs(videoEl.currentTime - timeInClip);
      if (timeDiff > 0.1) {
        videoEl.currentTime = timeInClip;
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
    getActiveVideoEl,
  ]);

  // Handle time updates with throttling
  const handleTimeUpdate = useCallback(
    (e: React.SyntheticEvent<HTMLVideoElement>) => {
      if (isLoading || isTransitioningRef.current) return;

      const now = Date.now();
      if (now - lastTimeUpdateRef.current < 250) return; // Throttle to 4 updates per second
      lastTimeUpdateRef.current = now;

      const video = e.currentTarget;

      // Check if nearing the end of the current clip and start transition
      if (
        currentClip &&
        nextClip &&
        video.currentTime >= currentClip.end_time - 0.2
      ) {
        if (!isTransitioningRef.current) {
          transitionToNextClip();
          return;
        }
      }

      // Calculate and report global time
      let globalTime = 0;
      for (let i = 0; i < currentIndex; i++) {
        globalTime += clips[i].end_time - clips[i].start_time;
      }

      if (currentClip) {
        globalTime += video.currentTime - currentClip.start_time;
      }

      onTimeUpdate(globalTime);
    },
    [
      clips,
      currentIndex,
      currentClip,
      nextClip,
      isLoading,
      onTimeUpdate,
      transitionToNextClip,
    ],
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
      {/* Video display with both video elements positioned absolute */}
      <div className="flex-1 flex items-center justify-center bg-neutral-950 relative overflow-hidden">
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-contain"
          onTimeUpdate={activeVideo === "main" ? handleTimeUpdate : undefined}
          style={{
            opacity: activeVideo === "main" ? 1 : 0,
            transition: "opacity 200ms ease-in-out",
          }}
        />
        <video
          ref={nextVideoRef}
          className="absolute inset-0 w-full h-full object-contain"
          onTimeUpdate={activeVideo === "next" ? handleTimeUpdate : undefined}
          style={{
            opacity: activeVideo === "next" ? 1 : 0,
            transition: "opacity 200ms ease-in-out",
          }}
        />
      </div>

      {/* Controls - unchanged */}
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
