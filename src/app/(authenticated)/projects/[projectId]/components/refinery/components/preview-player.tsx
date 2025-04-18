"use client";

import React, {
  type FC,
  useRef,
  useEffect,
  useState,
  useCallback,
} from "react";
import ReactPlayer from "react-player";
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

/* -------------------------------------------------------------------------- */
/*                                COMPONENT                                   */
/* -------------------------------------------------------------------------- */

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
  /* ---------------------------------------------------------------------- */
  /*                            REFS & STATE                                 */
  /* ---------------------------------------------------------------------- */

  const mainRef = useRef<ReactPlayer>(null);
  const nextRef = useRef<ReactPlayer>(null);

  const [volume, setVolume] = useState(1);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [activePlayer, setActivePlayer] = useState<"main" | "next">("main");
  const isTransitioningRef = useRef(false);
  const lastProgressRef = useRef(0);

  /* ---------------------------------------------------------------------- */
  /*                           DERIVED VALUES                                */
  /* ---------------------------------------------------------------------- */

  const totalDuration =
    playbackState.source === PlaybackSource.PREVIEW && selectedClip
      ? selectedClip.end_time
      : clips.reduce(
          (acc, clip) => acc + (clip.end_time - clip.start_time),
          0,
        );

  const currentClip =
    selectedClip && playbackState.source === PlaybackSource.PREVIEW
      ? selectedClip
      : clips[currentIndex];

  const nextClip = clips[currentIndex + 1];

  const currentUrl = currentClip
    ? getAssetUrl(currentClip.asset_id, assets)
    : null;
  const nextUrl = nextClip ? getAssetUrl(nextClip.asset_id, assets) : null;

  /* ---------------------------------------------------------------------- */
  /*                        HELPER – ACT/IDLE PLAYER                         */
  /* ---------------------------------------------------------------------- */

  const getActivePlayerRef = useCallback(
    () => (activePlayer === "main" ? mainRef : nextRef),
    [activePlayer],
  );

  const getIdlePlayerRef = useCallback(
    () => (activePlayer === "main" ? nextRef : mainRef),
    [activePlayer],
  );

  /* ---------------------------------------------------------------------- */
  /*                        VOLUME HANDLING                                  */
  /* ---------------------------------------------------------------------- */

  const handleVolumeChange = useCallback((value: number) => {
    setVolume(value / 100);
  }, []);

  /* ---------------------------------------------------------------------- */
  /*               TRANSITION BETWEEN CLIPS (FADES/SEEK)                     */
  /* ---------------------------------------------------------------------- */

  const transitionToNextClip = useCallback(() => {
    if (!nextClip || isTransitioningRef.current) return;

    isTransitioningRef.current = true;

    // Force‑seek idle player to next clip start & make sure it has the URL
    const idle = getIdlePlayerRef().current;
    if (idle && nextUrl) {
      idle.seekTo(nextClip.start_time, "seconds");
    }

    // Switch visible player
    setActivePlayer((prev) => (prev === "main" ? "next" : "main"));
    setCurrentIndex((idx) => idx + 1);

    // Allow CSS opacity transition to finish before clearing flag
    setTimeout(() => (isTransitioningRef.current = false), 250);
  }, [getIdlePlayerRef, nextClip, nextUrl]);

  /* ---------------------------------------------------------------------- */
  /*               SET UP URL & SEEK WHEN CLIP CHANGES                       */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (!currentClip || !currentUrl) return;

    setIsLoading(true);

    // MAIN (active) player: set url, volume, seek, then play if needed
    const active = getActivePlayerRef().current;
    active?.seekTo(currentClip.start_time, "seconds");

    // IDLE player: preload next clip if any
    if (nextClip && nextUrl) {
      const idle = getIdlePlayerRef().current;
      if (idle) idle.seekTo(nextClip.start_time, "seconds");
    }

    // clear loading as soon as the active player fires onReady
    const timer = setTimeout(() => setIsLoading(false), 300); // fallback
    return () => clearTimeout(timer);
  }, [
    currentClip,
    currentUrl,
    nextClip,
    nextUrl,
    getActivePlayerRef,
    getIdlePlayerRef,
  ]);

  /* ---------------------------------------------------------------------- */
  /*              DRIVE PLAY/PAUSE FROM EXTERNAL STATE                       */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    const player = getActivePlayerRef().current;
    if (!player) return;

    if (playbackState.isPlaying) {
      player.getInternalPlayer()?.play?.();
    } else {
      player.getInternalPlayer()?.pause?.();
    }
  }, [playbackState, getActivePlayerRef]);

  /* ---------------------------------------------------------------------- */
  /*          SYNC GLOBAL currentTime → PLAYER (seek when scrubbing)         */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    if (!currentClip || isTransitioningRef.current) return;

    // Compute which clip & second inside it the global time points to
    let acc = 0;
    let targetClipIdx = 0;
    let tInClip = currentTime;

    for (let i = 0; i < clips.length; i++) {
      const dur = clips[i].end_time - clips[i].start_time;
      if (acc + dur > currentTime) {
        targetClipIdx = i;
        tInClip = currentTime - acc + clips[i].start_time;
        break;
      }
      acc += dur;
    }

    // Clip jump?
    if (targetClipIdx !== currentIndex) {
      setCurrentIndex(targetClipIdx);
      return;
    }

    // Seek active player if drift > 100 ms
    const active = getActivePlayerRef().current;
    if (active) {
      const drift = Math.abs(
        active.getCurrentTime() - (tInClip ?? currentTime),
      );
      if (drift > 0.1) active.seekTo(tInClip, "seconds");
    }
  }, [currentTime, clips, currentIndex, currentClip, getActivePlayerRef]);

  /* ---------------------------------------------------------------------- */
  /*          HANDLE PER‑FRAME PROGRESS (≈ video.onTimeUpdate)               */
  /* ---------------------------------------------------------------------- */

  const handleProgress = useCallback(
    (playedSeconds: number) => {
      if (isLoading || isTransitioningRef.current) return;

      const now = Date.now();
      if (now - lastProgressRef.current < 250) return; // throttle 4 Hz
      lastProgressRef.current = now;

      // approaching clip end?
      if (
        currentClip &&
        nextClip &&
        playedSeconds >= currentClip.end_time - 0.2
      ) {
        transitionToNextClip();
        return;
      }

      // translate local time → global timeline
      let global = 0;
      for (let i = 0; i < currentIndex; i++) {
        global += clips[i].end_time - clips[i].start_time;
      }
      if (currentClip) global += playedSeconds - currentClip.start_time;

      onTimeUpdate(global);
    },
    [
      isLoading,
      currentClip,
      nextClip,
      currentIndex,
      clips,
      onTimeUpdate,
      transitionToNextClip,
    ],
  );

  /* ---------------------------------------------------------------------- */
  /*                               RENDER                                    */
  /* ---------------------------------------------------------------------- */

  if (!currentUrl) {
    return (
      <div className="flex items-center justify-center h-full w-full bg-neutral-900 text-neutral-400">
        No timeline or finished playback.
      </div>
    );
  }

  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2;
  const fmt = (s: number) =>
    `${Math.floor(s / 60)
      .toString()
      .padStart(2, "0")}:${Math.floor(s % 60)
      .toString()
      .padStart(2, "0")}`;

  return (
    <div className="w-full h-full flex flex-col bg-neutral-900 overflow-hidden">
      {/* ------------------------------------------------------------------ */}
      {/*                         VIDEO DISPLAY AREA                         */}
      {/* ------------------------------------------------------------------ */}
      <div className="flex-1 bg-neutral-950 relative overflow-hidden">
        <ReactPlayer
          ref={mainRef}
          url={currentUrl}
          width="100%"
          height="100%"
          playing={activePlayer === "main" && playbackState.isPlaying}
          muted={volume === 0}
          volume={volume}
          onProgress={({ playedSeconds }) => {
            if (activePlayer === "main") handleProgress(playedSeconds);
          }}
          onReady={() => setIsLoading(false)}
          config={{ file: { attributes: { controlsList: "nodownload" } } }}
          style={{
            position: "absolute",
            inset: 0,
            objectFit: "contain",
            opacity: activePlayer === "main" ? 1 : 0,
            transition: "opacity 250ms ease",
          }}
          progressInterval={250}
        />

        {/* preload / next */}
        <ReactPlayer
          ref={nextRef}
          url={nextUrl ?? undefined}
          width="100%"
          height="100%"
          playing={activePlayer === "next" && playbackState.isPlaying}
          muted={volume === 0}
          volume={volume}
          onProgress={({ playedSeconds }) => {
            if (activePlayer === "next") handleProgress(playedSeconds);
          }}
          onReady={() => void 0}
          config={{ file: { attributes: { controlsList: "nodownload" } } }}
          style={{
            position: "absolute",
            inset: 0,
            objectFit: "contain",
            opacity: activePlayer === "next" ? 1 : 0,
            transition: "opacity 250ms ease",
          }}
          progressInterval={250}
        />
      </div>

      {/* ------------------------------------------------------------------ */}
      {/*                               CONTROLS                             */}
      {/* ------------------------------------------------------------------ */}
      <div className="p-4 bg-neutral-900">
        <div className="flex items-center justify-between">
          {/* --- volume --------------------------------------------------- */}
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
              onValueChange={([v]) => handleVolumeChange(v)}
            />
          </div>

          {/* --- transport ----------------------------------------------- */}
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

          {/* --- timecode ----------------------------------------------- */}
          <div className="text-sm text-neutral-400">
            {fmt(currentTime)} / {fmt(totalDuration)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PreviewPlayer;
