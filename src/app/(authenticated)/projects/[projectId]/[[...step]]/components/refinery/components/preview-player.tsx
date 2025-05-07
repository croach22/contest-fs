"use client";

import React, { FC, useRef, useEffect, useState, useCallback } from "react";
import type { Asset } from "@/types/asset";
import type { ProjectClip } from "@/types/project";
import { Button } from "@/components/ui/button";
import {
  Play,
  Pause,
  Volume2,
  Volume1,
  VolumeX,
} from "lucide-react";
import { Slider } from "@/components/ui/slider";
import MultiClipPlayer, {
  MultiClipPlayerHandle,
} from "@/components/clip-player";
import { formatSecondsToPlaybackTime } from "@/lib/utils";

interface PreviewPlayerProps {
  clips: ProjectClip[];
  assets: Asset[];
  currentTime: number;
  onTimeUpdate: (time: number) => void;
  playbackState: boolean;
  onPlayPause: () => void;
  scrubTime: number | undefined;
}

const PreviewPlayer: FC<PreviewPlayerProps> = ({
  clips,
  assets,
  currentTime,
  onTimeUpdate,
  playbackState,
  onPlayPause,
  scrubTime,
}) => {
  // Refs and state
  const playerRef = useRef<MultiClipPlayerHandle>(null);
  const lastTimeFromPlayer = useRef(0);
  const [volume, setVolume] = useState(1);

  const playableClips = clips;

  const totalDuration = clips.reduce(
    (a, c) => a + (c.end_time - c.start_time),
    0,
  );

  // Sync playback state with player
  useEffect(() => {
    if (!playerRef.current) return;
    if (playbackState) {
      playerRef.current.play();
    } else {
      playerRef.current.pause();
    }
  }, [playbackState]);

  // Sync external seek every 100ms
  const SEEK_TOLERANCE = 0.1; // seconds
  useEffect(() => {
    if (
      Math.abs(currentTime - lastTimeFromPlayer.current) < SEEK_TOLERANCE ||
      !playerRef.current
    ) {
      return;
    }
    playerRef.current.seek(currentTime);
  }, [currentTime]);

  // Handlers
  const handleVolume = useCallback(
    ([v]: number[]) => {
      const val = v / 100;
      setVolume(val);
      playerRef.current?.setVolume(val);
    },
    [setVolume],
  );

  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  return (
    <div className="w-full h-full flex flex-col bg-neutral-900 items-center max-w-[550px]">
      {/* video surface */}
      <div className="flex relative bg-neutral-950 aspect-[9/16] h-full w-min">
        <MultiClipPlayer
          ref={playerRef}
          clips={playableClips}
          assets={assets}
          className="absolute inset-0"
          onProgress={(t) => {
            lastTimeFromPlayer.current = t;
            onTimeUpdate(t);
          }}
          scrubTime={scrubTime}
        />
      </div>

      {/* controls */}
      <div className="p-4 bg-neutral-900 w-full">
        <div className="flex items-center justify-between">
          {/* volume */}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={onPlayPause}>
              {playbackState ? (
                <Pause className="size-5 fill-white" />
              ) : (
                <Play className="size-5 fill-white" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleVolume([volume === 0 ? 100 : 0])}
            >
              <VolumeIcon className="size-5 fill-white" />
            </Button>
            <Slider
              value={[volume * 100]}
              max={100}
              className="w-24 [&_[role=slider]]:bg-white [&_[role=slider]]:border-white"
              onValueChange={handleVolume}
            />
          </div>

          {/* transport */}
          <div className="flex gap-1 font-semibold">
            <span className="text-sm text-red-400">
            {formatSecondsToPlaybackTime(currentTime)}
            </span>
            <span className="text-sm text-neutral-400">
              /
            </span>
            <span className="text-sm text-neutral-100">
            {formatSecondsToPlaybackTime(totalDuration)}
            </span>
          </div>


        </div>
      </div>
    </div>
  );
};

export default PreviewPlayer;
