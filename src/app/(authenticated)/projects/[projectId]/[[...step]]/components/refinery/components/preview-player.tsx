"use client";

import React, { FC, useRef, useEffect, useState, useCallback } from "react";
import { PlaybackSource, PlaybackState } from "@/enums/playback";
import type { Asset } from "@/types/asset";
import type { ProjectClip } from "@/types/project";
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
import MultiClipPlayer, {
  MultiClipPlayerHandle,
} from "@/components/clip-player";
import { formatSecondsToPlaybackTime } from "@/lib/utils";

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
  // Refs and state
  const playerRef = useRef<MultiClipPlayerHandle>(null);
  const lastTimeFromPlayer = useRef(0);
  const [volume, setVolume] = useState(1);

  const playableClips =
    playbackState.source === PlaybackSource.PREVIEW && selectedClip
      ? [selectedClip]
      : clips;

  const totalDuration =
    playbackState.source === PlaybackSource.PREVIEW && selectedClip
      ? selectedClip.end_time
      : clips.reduce((a, c) => a + (c.end_time - c.start_time), 0);

  // Sync playback state with player
  useEffect(() => {
    if (!playerRef.current) return;
    if (playbackState.isPlaying) {
      playerRef.current.play();
    } else {
      playerRef.current.pause();
    }
  }, [playbackState.isPlaying]);

  // Sync external seek every 250ms
  const SEEK_TOLERANCE = 0.25; // seconds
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

  const handlePrev = () => {
    playerRef.current?.prevClip();
    onPreviousClip();
  };

  const handleNext = () => {
    playerRef.current?.nextClip();
    onNextClip();
  };

  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;

  /* ───────── JSX ───────── */
  return (
    <div className="w-full h-full flex flex-col bg-neutral-900 overflow-hidden">
      {/* video surface */}
      <div className="flex-1 relative bg-neutral-950">
        <MultiClipPlayer
          ref={playerRef}
          clips={playableClips}
          assets={assets}
          className="absolute inset-0"
          onProgress={(t) => {
            lastTimeFromPlayer.current = t;
            onTimeUpdate(t);
          }}
        />
      </div>

      {/* controls */}
      <div className="p-4 bg-neutral-900">
        <div className="flex items-center justify-between">
          {/* volume */}
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleVolume([volume === 0 ? 100 : 0])}
            >
              <VolumeIcon className="h-4 w-4" />
            </Button>
            <Slider
              value={[volume * 100]}
              max={100}
              className="w-24 [&_[role=slider]]:bg-white [&_[role=slider]]:border-white"
              onValueChange={handleVolume}
            />
          </div>

          {/* transport */}
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={handlePrev}
              disabled={
                playableClips.length === 1 ||
                playbackState.source === PlaybackSource.PREVIEW
              }
            >
              <SkipBack className="h-4 w-4" />
            </Button>

            <Button variant="ghost" size="icon" onClick={onPlayPause}>
              {playbackState.isPlaying ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={handleNext}
              disabled={
                playableClips.length === 1 ||
                playbackState.source === PlaybackSource.PREVIEW
              }
            >
              <SkipForward className="h-4 w-4" />
            </Button>
          </div>

          <span className="text-sm text-neutral-400">
            {formatSecondsToPlaybackTime(currentTime)} /{" "}
            {formatSecondsToPlaybackTime(totalDuration)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default PreviewPlayer;
