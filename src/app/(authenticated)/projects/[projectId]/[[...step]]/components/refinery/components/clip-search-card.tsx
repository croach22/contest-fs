/* app/components/ClipSearchCard.tsx */
"use client";

import React, {
  useState,
  useRef,
  useCallback,
} from "react";
import ReactPlayer from "react-player";
import { formatTimeSecond } from "@/lib/utils";
import { useDrag } from "react-dnd";
import { DRAG_TYPE_CLIP_SEARCH_CARD } from "../types/dnd-types";
import type { Asset } from "@/types/asset";
import { Button } from "@/components/ui/button";
import { PauseIcon, PlayIcon, XIcon } from "lucide-react";
import { useSpriteMeta } from '@/hooks/use-sprites';

interface ClipSearchCardProps {
  assetId: number;
  title: string;
  startTime: number;
  endTime: number;
  overview: string;
  className?: string;
  onReplace?: () => void;
  variants: Asset["variants"];
  isViewing: boolean;
  setIsViewing: (playing: boolean) => void;
}

export default function ClipSearchCard({
  assetId,
  title,
  startTime,
  endTime,
  overview,
  className,
  onReplace,
  variants,
  isViewing,
  setIsViewing,
}: Readonly<ClipSearchCardProps>) {
  /* ─────────── drag-n-drop */
  const [{ isDragging }, dragRef] = useDrag({
    type: DRAG_TYPE_CLIP_SEARCH_CARD,
    item: { assetId, startTime, endTime, overview },
    collect: (m) => ({ isDragging: m.isDragging() }),
  });

  /* ─────────── sprite sheet meta */
  const { sprite } = useSpriteMeta(variants.hls?.trickplay.video_url);

  /* ─────────── component state */
  const [hoverPct, setHoverPct]   = useState(0);  // 0-1 across card
  const [isHover, setIsHover]     = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress]   = useState(0);

  const playerRef = useRef<ReactPlayer>(null);

  const clipDuration = endTime - startTime;
  const opacity      = isDragging ? 0.5 : 1;

  /* ─────────── helper: compute bg-style for a given time (s) */
  const bgStyleForTime = useCallback(
    (t: number) => {
      if (!sprite) return {};
      const isPortrait = sprite.h > sprite.w;
      const idx   = Math.floor(t / sprite.interval);
      const col   = idx % sprite.cols;
      const row   = Math.floor(idx / sprite.cols);

      const stepX = 100 / (sprite.cols - 1);
      const stepY = 100 / (sprite.rows - 1);

      return {
        backgroundImage:    `url(${sprite.url})`,
        backgroundSize:     `${sprite.cols * 100}% ${sprite.rows * 100}%`,
        backgroundPosition: `${col * stepX}% ${row * stepY}%`,
        backgroundRepeat:   "no-repeat",
        height:            isPortrait ? "100%" : "33%",
      } as const;
    },
    [sprite],
  );

  /* ─────────── derived styles */
  const baseTime = isHover ? startTime + hoverPct * clipDuration : startTime;
  const spriteStyle = sprite ? bgStyleForTime(baseTime) : {};

  /* ─────────── hover handler */
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sprite) return;
    const { left, width } = e.currentTarget.getBoundingClientRect();
    const pct = Math.min(Math.max((e.clientX - left) / width, 0), 1);
    setHoverPct(pct);
  };

  /* ─────────── full-view progress */
  const handleProgress = ({ playedSeconds }: { playedSeconds: number }) => {
    if (!isViewing) return;
    const pct = ((playedSeconds - startTime) / clipDuration) * 100;
    setProgress(Math.max(0, Math.min(100, pct)));
  };

  /* ─────────── controls */
  const handlePlayPause = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPlaying((p) => !p);
  };

  const handleSeekBar = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!playerRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct  = (e.clientX - rect.left) / rect.width;
    playerRef.current.seekTo(startTime + pct * clipDuration, "seconds");
    setProgress(pct * 100);
  };

  const handleEnded = () => {
    setIsPlaying(false);
    setIsViewing(false);
    setProgress(0);
  };

  /* ─────────── JSX */
  return (
    <div
      ref={dragRef as unknown as React.RefObject<HTMLDivElement>}
      className={`bg-neutral-800 rounded-md overflow-hidden hover:bg-neutral-700/50 transition-colors border border-neutral-700 ${
        className ?? ""
      }`}
      style={{ opacity }}
    >
      <div
        className="relative w-full aspect-[9/16] cursor-pointer flex items-center justify-center bg-black"
        onPointerEnter={() => setIsHover(true)}
        onPointerLeave={() => setIsHover(false)}
        onPointerMove={handlePointerMove}
        onClick={(e) => {
          e.stopPropagation();
          setIsViewing(true);
          setIsPlaying(true);
        }}
      >
        {/* ─────────── thumbnail & hover scrub */}
        {!isViewing && (
          <div
            className="w-full"
            style={spriteStyle}
          />
        )}

        {/* ─────────── full-view player */}
        {isViewing && (
          <ReactPlayer
            ref={playerRef}
            url={variants.hls?.p720?.video_url}
            playing={isPlaying}
            muted={false}
            width="100%"
            height="100%"
            className="absolute inset-0 object-cover"
            config={{ file: { attributes: { preload: "auto", playsInline: true } } }}
            onProgress={handleProgress}
            onEnded={handleEnded}
          />
        )}

        {/* ─────────── title + time code */}
        {!isViewing && (
          <>
            <div className="absolute bottom-0 left-0 right-0 bg-neutral-900/50 px-2 py-4 z-20">
              <h3 className="text-white font-medium text-xs line-clamp-1">
                {title.length > 12 ? `${title.slice(0, 10)}…` : title}
              </h3>
              <div className="text-white text-xs">
                {`${formatTimeSecond(startTime)} – ${formatTimeSecond(endTime)}`}
              </div>
            </div>

            {/* blue cursor line */}
            {isHover && (
              <div
                className="absolute top-0 bottom-0 w-[2px] bg-blue-300/50 pointer-events-none"
                style={{ left: `${hoverPct * 100}%` }}
              />
            )}
          </>
        )}

        {/* ─────────── full-view controls */}
        {isViewing && (
          <>
            <div className="absolute bottom-0 left-0 right-0 bg-neutral-900/60 p-2 z-10">
              <Button
                size="icon"
                onClick={handlePlayPause}
                className="w-8 h-8 flex items-center justify-center bg-white/20 rounded-full hover:bg-white/30 transition-colors"
              >
                {isPlaying ? (
                  <PauseIcon className="h-4 w-4 text-white" />
                ) : (
                  <PlayIcon className="h-4 w-4 text-white" />
                )}
              </Button>

              {onReplace && (
                <Button
                  size="sm"
                  className="absolute top-2 right-2 z-10 bg-white text-black hover:bg-white/80 h-8"
                  onClick={(e) => {
                    e.stopPropagation();
                    onReplace();
                  }}
                >
                  Replace
                </Button>
              )}

              <div
                className="mt-2 h-1 bg-neutral-600 rounded cursor-pointer"
                onClick={handleSeekBar}
              >
                <div
                  className="h-full bg-white rounded"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="flex justify-between text-xs text-white mt-1">
                <span>{formatTimeSecond(startTime)}</span>
                <span>{formatTimeSecond(endTime)}</span>
              </div>
            </div>

            {/* close button */}
            <Button
              variant="ghost"
              className="absolute top-2 left-2 z-10 text-white"
              onClick={(e) => {
                e.stopPropagation();
                setIsViewing(false);
                setIsPlaying(false);
              }}
            >
              <XIcon className="h-4 w-4" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
