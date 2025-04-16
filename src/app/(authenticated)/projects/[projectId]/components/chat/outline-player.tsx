"use client";

import type React from "react";
import { type FC, useRef, useEffect, useState, useCallback } from "react";
import type { Asset } from "@/types/asset";
import { Button } from "@/components/ui/button";
import { Play, Pause, Volume2, Maximize2 } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import type { ProjectClip } from "@/types/project";
import { getAssetUrl } from "@/lib/utils";

interface OutlinePlayerProps {
  clips: ProjectClip[];
  assets: Asset[];
}

const OutlinePlayer: FC<OutlinePlayerProps> = ({ clips, assets }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const nextVideoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [currentClipIndex, setCurrentClipIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  // Track which video element is active
  const [activeVideo, setActiveVideo] = useState<"main" | "next">("main");
  // Track last timeupdate to throttle updates
  const lastTimeUpdateRef = useRef(0);

  // Calculate total duration and current global time
  const totalDuration = clips.reduce(
    (acc, clip) => acc + (clip.end_time - clip.start_time),
    0,
  );

  // Get current and next clips and URLs
  const currentClip = clips[currentClipIndex];
  const nextClip = clips[currentClipIndex + 1];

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

  // Calculate global time and progress
  const getGlobalTime = useCallback(() => {
    if (!currentClip) return 0;
    const videoEl = getActiveVideoEl();
    if (!videoEl) return 0;

    let time = 0;
    for (let i = 0; i < currentClipIndex; i++) {
      time += clips[i].end_time - clips[i].start_time;
    }
    return time + (videoEl.currentTime - currentClip.start_time);
  }, [clips, currentClipIndex, currentClip, getActiveVideoEl]);

  // if clips change, reset current time and clip index and playing
  useEffect(() => {
    setCurrentClipIndex(0);
    setCurrentTime(0);
    setPlaying(false);
    setActiveVideo("main");
  }, [clips]);

  // Transition logic
  const transitionToNextClip = useCallback(() => {
    if (!nextClip || isTransitioning) return;

    setIsTransitioning(true);

    const currentVideoEl = getActiveVideoEl();
    const nextVideoEl = getPreloadVideoEl();

    if (!currentVideoEl || !nextVideoEl) return;

    // Make sure next video is ready
    if (nextVideoEl.readyState < 3) {
      // HAVE_FUTURE_DATA = 3
      // If not ready yet, set it up and wait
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
        if (playing) {
          nextVideoEl.play().catch(console.error);
        }
      }

      // Update state after transition
      setCurrentClipIndex((prevIndex) => prevIndex + 1);
      setActiveVideo(activeVideo === "main" ? "next" : "main");

      // Reset transition flag after a short delay to allow animation to complete
      setTimeout(() => {
        setIsTransitioning(false);
      }, 250);
    }
  }, [
    nextClip,
    nextUrl,
    volume,
    playing,
    isTransitioning,
    getActiveVideoEl,
    getPreloadVideoEl,
    activeVideo,
  ]);

  // Handle time updates and check for transitions
  useEffect(() => {
    const videoEl = getActiveVideoEl();
    if (!videoEl || !currentClip) return;

    const handleTimeUpdate = (e: Event) => {
      const video = e.target as HTMLVideoElement;

      // Throttle updates to improve performance
      const now = Date.now();
      if (now - lastTimeUpdateRef.current < 250) return;
      lastTimeUpdateRef.current = now;

      setCurrentTime(getGlobalTime());

      // Check if nearing the end of the current clip (200ms buffer)
      if (
        currentClip &&
        nextClip &&
        video.currentTime >= currentClip.end_time - 0.2
      ) {
        if (!isTransitioning) {
          transitionToNextClip();
        }
      } else if (video.currentTime >= currentClip.end_time) {
        // If we're at the end and no next clip
        if (currentClipIndex >= clips.length - 1) {
          video.pause();
          setPlaying(false);
        }
      }
    };

    videoEl.addEventListener("timeupdate", handleTimeUpdate);

    return () => {
      videoEl.removeEventListener("timeupdate", handleTimeUpdate);
    };
  }, [
    currentClip,
    nextClip,
    currentClipIndex,
    clips.length,
    isTransitioning,
    getActiveVideoEl,
    getGlobalTime,
    transitionToNextClip,
  ]);

  // Handle play/pause
  const togglePlay = useCallback(() => {
    if (isTransitioning) return;
    const videoEl = getActiveVideoEl();
    if (!videoEl) return;

    if (playing) {
      videoEl.pause();
    } else {
      videoEl.play().catch(console.error);
    }
    setPlaying(!playing);
  }, [playing, isTransitioning, getActiveVideoEl]);

  // Setup initial videos
  useEffect(() => {
    if (!currentClip || !currentUrl) return;

    const currentVideoEl = getActiveVideoEl();
    const nextVideoEl = getPreloadVideoEl();

    if (!currentVideoEl) return;

    setIsTransitioning(true);

    const handleCanPlay = () => {
      setIsTransitioning(false);
      if (playing) {
        currentVideoEl.play().catch(console.error);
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

    if (nextVideoEl && nextUrl && nextClip) {
      nextVideoEl.style.opacity = "0";
      nextVideoEl.style.transition = "opacity 200ms ease-in-out";

      // Preload next clip
      nextVideoEl.src = nextUrl;
      nextVideoEl.currentTime = nextClip.start_time;
      nextVideoEl.volume = volume;
      nextVideoEl.load();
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
    playing,
    getActiveVideoEl,
    getPreloadVideoEl,
  ]);

  // Handle seeking
  const handleSeek = useCallback(
    ([value]: number[]) => {
      if (clips.length === 0) return;

      const targetTime = (value / 100) * totalDuration;
      let accumulatedTime = 0;
      let targetClip = 0;
      let timeInClip = 0;

      // Find target clip and time
      for (let i = 0; i < clips.length; i++) {
        const clipDuration = clips[i].end_time - clips[i].start_time;
        if (accumulatedTime + clipDuration > targetTime) {
          targetClip = i;
          timeInClip = clips[i].start_time + (targetTime - accumulatedTime);
          break;
        }
        accumulatedTime += clipDuration;
      }

      // If seeking to a different clip, reset transition state
      if (targetClip !== currentClipIndex) {
        setIsTransitioning(true);
        setCurrentClipIndex(targetClip);
        // Will trigger useEffect for clip change
      } else {
        // Just update the time in the current clip
        const videoEl = getActiveVideoEl();
        if (videoEl) {
          videoEl.currentTime = timeInClip;
        }
      }
    },
    [clips, totalDuration, currentClipIndex, getActiveVideoEl],
  );

  // Handle volume change
  const handleVolumeChange = useCallback(([value]: number[]) => {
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

  if (!currentUrl || clips.length === 0) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-neutral-900 text-neutral-400">
        No video available
      </div>
    );
  }

  // Calculate global progress
  const progress = (currentTime / totalDuration) * 100;

  return (
    <div className="relative aspect-video w-full bg-black group">
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-contain"
        style={{
          opacity: activeVideo === "main" ? 1 : 0,
          transition: "opacity 200ms ease-in-out",
        }}
      />
      <video
        ref={nextVideoRef}
        className="absolute inset-0 w-full h-full object-contain"
        style={{
          opacity: activeVideo === "next" ? 1 : 0,
          transition: "opacity 200ms ease-in-out",
        }}
      />

      {/* Overlay controls */}
      <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-black/50 via-transparent to-black/50 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        {/* Top controls */}
        <div className="p-4 pointer-events-auto">
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:bg-white/20"
          >
            <Maximize2 className="h-5 w-5" />
          </Button>
        </div>

        {/* Center play button */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-auto">
          <Button
            variant="ghost"
            size="icon"
            className="h-12 w-12 text-white hover:bg-white/20"
            onClick={togglePlay}
            disabled={isTransitioning}
          >
            {playing ? (
              <Pause className="h-6 w-6" />
            ) : (
              <Play className="h-6 w-6" />
            )}
          </Button>
        </div>

        {/* Bottom controls */}
        <div className="p-4 space-y-2 pointer-events-auto">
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
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:bg-white/20"
            >
              <Volume2 className="h-5 w-5" />
            </Button>
            <Slider
              value={[volume * 100]}
              max={100}
              className="w-20"
              onValueChange={handleVolumeChange}
            />
            <div className="ml-auto text-xs text-white">
              {Math.floor(currentTime / 60)}:
              {Math.floor(currentTime % 60)
                .toString()
                .padStart(2, "0")}{" "}
              /{Math.floor(totalDuration / 60)}:
              {Math.floor(totalDuration % 60)
                .toString()
                .padStart(2, "0")}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OutlinePlayer;
