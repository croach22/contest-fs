"use client";

import React, { useRef, useState } from "react";
import type { FC } from "react";
import type { Asset } from "@/types/asset";
import type { ProjectClip } from "@/types/project";
import { Button } from "@/components/ui/button";
import { Play, Pause, Volume2, Maximize2 } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import MultiClipPlayer, {
  MultiClipPlayerHandle,
} from "@/components/clip-player";
import { formatSecondsToPlaybackTime } from "@/lib/utils";

interface OutlinePlayerProps {
  clips: ProjectClip[];
  assets: Asset[];
}

const OutlinePlayer: FC<OutlinePlayerProps> = ({ clips, assets }) => {
  // Refs and state
  const playerRef = useRef<MultiClipPlayerHandle>(null);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [current, setCurrent] = useState(0);

  const totalDuration = clips.reduce(
    (a, c) => a + (c.end_time - c.start_time),
    0,
  );

  // Handle play/pause, seek, and volume
  const togglePlay = () => {
    if (!playerRef.current) return;
    if (playing) playerRef.current.pause();
    else playerRef.current.play();
    setPlaying(!playing);
  };

  const handleSeek = ([p]: number[]) => {
    if (!playerRef.current) return;
    playerRef.current.seek((p / 100) * totalDuration);
  };

  const handleVolume = ([v]: number[]) => {
    const val = v / 100;
    setVolume(val);
    playerRef.current?.setVolume(val);
  };

  const progress = (current / totalDuration) * 100;

  if (clips.length === 0) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-neutral-900 text-neutral-400">
        No video available
      </div>
    );
  }

  return (
    <div className="relative aspect-video w-full bg-black group">
      {/* The reusable player */}
      {clips.length > 0 && (
        <MultiClipPlayer
          ref={playerRef}
          clips={clips}
          assets={assets}
          onProgress={(t) => setCurrent(t)}
          className="absolute inset-0"
        />
      )}

      {/* Overlay UI */}
      <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-b from-black/50 via-transparent to-black/50 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="p-4">
          <Button variant="ghost" size="icon" className="text-white/80">
            <Maximize2 className="h-5 w-5" />
          </Button>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <Button
            variant="ghost"
            size="icon"
            className="h-12 w-12 text-white/90"
            onClick={togglePlay}
          >
            {playing ? (
              <Pause className="h-6 w-6" />
            ) : (
              <Play className="h-6 w-6" />
            )}
          </Button>
        </div>

        <div className="p-4 space-y-2">
          <Slider
            value={[progress]}
            max={100}
            step={0.1}
            className="w-full [&_[role=slider]]:h-3 [&_[role=slider]]:w-3 [&_[role=slider]]:border-white"
            onValueChange={handleSeek}
          />

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="text-white/80">
              <Volume2 className="h-5 w-5" />
            </Button>
            <Slider
              value={[volume * 100]}
              max={100}
              onValueChange={handleVolume}
              className="w-20"
            />
            <span className="ml-auto text-xs text-white">
              {formatSecondsToPlaybackTime(current)} /{" "}
              {formatSecondsToPlaybackTime(totalDuration)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OutlinePlayer;
