"use client";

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
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [volume, setVolume] = useState(1);
  const [currentClipIndex, setCurrentClipIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);

  // Calculate total duration and current global time
  const totalDuration = clips.reduce(
    (acc, clip) => acc + (clip.end_time - clip.start_time),
    0,
  );

  // if clips change, reset current time and clip index and playing
  useEffect(() => {
    setCurrentClipIndex(0);
    setCurrentTime(0);
    setPlaying(false);
  }, [clips]);

  // Get current clip and URL
  const currentClip = clips[currentClipIndex];
  const currentUrl = currentClip
    ? getAssetUrl(currentClip.asset_id, assets)
    : null;

  // Calculate global time and progress
  const getGlobalTime = useCallback(() => {
    if (!currentClip || !videoRef.current) return 0;
    let time = 0;
    for (let i = 0; i < currentClipIndex; i++) {
      time += clips[i].end_time - clips[i].start_time;
    }
    return time + (videoRef.current.currentTime - currentClip.start_time);
  }, [clips, currentClipIndex, currentClip]);

  // Handle play/pause
  const togglePlay = useCallback(() => {
    if (!videoRef.current || isTransitioning) return;
    if (playing) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(console.error);
    }
    setPlaying(!playing);
  }, [playing, isTransitioning]);

  // Setup video when clip changes
  useEffect(() => {
    if (!videoRef.current || !currentClip || !currentUrl) return;

    const video = videoRef.current;
    setIsTransitioning(true);

    const handleCanPlay = () => {
      setIsTransitioning(false);
      if (playing) {
        video.play().catch(console.error);
      }
    };

    const handleTimeUpdate = () => {
      setCurrentTime(getGlobalTime());

      // Check for clip end
      if (video.currentTime >= currentClip.end_time) {
        if (currentClipIndex < clips.length - 1) {
          setCurrentClipIndex((prev) => prev + 1);
        } else {
          video.pause();
          setPlaying(false);
        }
      }
    };

    video.addEventListener("canplay", handleCanPlay);
    video.addEventListener("timeupdate", handleTimeUpdate);

    // Set up new clip
    if (video.src !== currentUrl) {
      video.src = currentUrl;
      video.load();
    }
    video.currentTime = currentClip.start_time;
    video.volume = volume;

    return () => {
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("timeupdate", handleTimeUpdate);
    };
  }, [
    currentClip,
    currentUrl,
    volume,
    playing,
    currentClipIndex,
    clips.length,
    getGlobalTime,
  ]);

  // Handle seeking
  const handleSeek = useCallback(
    ([value]: number[]) => {
      if (!videoRef.current || clips.length === 0) return;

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

      // Update clip and time
      setCurrentClipIndex(targetClip);
      if (videoRef.current) {
        videoRef.current.currentTime = timeInClip;
      }
    },
    [clips, totalDuration],
  );

  // Handle volume change
  const handleVolumeChange = useCallback(([value]: number[]) => {
    if (!videoRef.current) return;
    const newVolume = value / 100;
    videoRef.current.volume = newVolume;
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
