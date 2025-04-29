"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import ReactPlayer from "react-player";
import { formatTimeSecond } from "@/lib/utils";
import { useDrag } from "react-dnd";
import { DRAG_TYPE_CLIP_SEARCH_CARD } from "../types/dnd-types";
import type { Asset } from "@/types/asset";
import { Button } from "@/components/ui/button";
import { PauseIcon, PlayIcon, XIcon } from "lucide-react";
import Image from "next/image";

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
  thumbnail?: string;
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
  thumbnail,
}: Readonly<ClipSearchCardProps>) {
  const [{ isDragging }, dragRef] = useDrag({
    type: DRAG_TYPE_CLIP_SEARCH_CARD,
    item: { assetId, startTime, endTime, overview },
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
  });

  const playerRef = useRef<ReactPlayer>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hover, setHover] = useState(false);
  const [cursorPct, setCursorPct] = useState(0); // 0-1

  const clipDuration = endTime - startTime;
  const opacity = isDragging ? 0.5 : 1;
  const url = variants.hls?.p720.video_url;

  useEffect(() => {
    if (playerRef.current) {
      playerRef.current.seekTo(startTime, "seconds");
    }
  }, [startTime, isViewing]);

  // Scrub on hover by seeking, not playing
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!playerRef.current || isViewing) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const fraction = (e.clientX - rect.left) / rect.width;
    const time = startTime + clipDuration * fraction;
    playerRef.current.seekTo(time, "seconds");
  };
  const handleMouseLeave = () => {
    if (!playerRef.current || isViewing) return;
    playerRef.current.seekTo(startTime, "seconds");
  };

  // Enter full view and start playing
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsViewing(true);
    setIsPlaying(true);
    playerRef.current?.seekTo(startTime, "seconds");
    playerRef.current?.getInternalPlayer()?.play();
  };

  const onMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!playerRef.current || duration === 0 || isViewing) return;
      const { left, width } = e.currentTarget.getBoundingClientRect();
      const pct = Math.min(Math.max((e.clientX - left) / width, 0), 1); // clamp 0‑1
      playerRef.current.seekTo(pct, "fraction");
      setCursorPct(pct);
    },
    [duration, isViewing],
  );

  // Update progress in full view
  const handleProgress = (state: { playedSeconds: number }) => {
    if (!isViewing) return;
    const played = state.playedSeconds;
    const clipProgress = ((played - startTime) / clipDuration) * 100;
    setProgress(Math.max(0, Math.min(100, clipProgress)));
  };

  // Handle clip end
  const handleEnded = () => {
    playerRef.current?.seekTo(startTime, "seconds");
    setIsPlaying(false);
    setIsViewing(false);
    setProgress(0);
  };

  // Play/pause in full view
  const togglePlayPause = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    // play/pause when isPlaying changes
    if (playerRef.current) {
      if (isPlaying) {
        playerRef.current.getInternalPlayer()?.play();
      } else {
        playerRef.current.getInternalPlayer()?.pause();
      }
    }
  }, [isPlaying]);

  // Seek via progress bar
  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!playerRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const fraction = (e.clientX - rect.left) / rect.width;
    const time = startTime + clipDuration * fraction;
    playerRef.current.seekTo(time, "seconds");
    setProgress(fraction * 100);
  };

  return (
    <div
      ref={dragRef as unknown as React.RefObject<HTMLDivElement>}
      className={`bg-neutral-800 rounded-md overflow-hidden hover:bg-neutral-700/50 transition-colors border border-neutral-700 ${className ?? ""}`}
      style={{ opacity }}
    >
      <div
        className="relative w-full aspect-[9/16] cursor-pointer"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        onClick={handleClick}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        onPointerMove={onMove}
      >
        {hover || isViewing ? (
          <ReactPlayer
            ref={playerRef}
            url={url}
            playing={isViewing}
            muted={!isViewing}
            controls={false}
            width="100%"
            height="100%"
            className="absolute inset-0 object-cover"
            config={{ file: { attributes: { preload: "metadata" } } }}
            onProgress={handleProgress}
            onEnded={handleEnded}
            onDuration={setDuration}
          />
        ) : (
          <Image
            src={thumbnail ?? ""}
            alt={title}
            className="absolute inset-0 object-cover"
            fill
            sizes="(max-width: 768px) 100vw, 300px"
          />
        )}

        {!isViewing && (
          <>
            <div className="absolute bottom-0 left-0 right-0 bg-neutral-900/50 px-2 py-4 z-20">
              <h3 className="text-white font-medium text-xs line-clamp-1">
                {title.length > 12 ? `${title.slice(0, 10)}...` : title}
              </h3>
              <div className="text-white text-xs">
                {`${formatTimeSecond(startTime)} – ${formatTimeSecond(endTime)}`}
              </div>
            </div>
            {hover && (
              <div
                className="absolute top-0 bottom-0 w-[2px] bg-blue-300/50 pointer-events-none"
                style={{ left: `${cursorPct * 100}%` }}
              />
            )}
          </>
        )}

        {isViewing && (
          <>
            {" "}
            {/* Full-view controls */}
            <div className="absolute bottom-0 left-0 right-0 bg-neutral-900/60 p-2 z-10">
              <Button
                size="icon"
                onClick={togglePlayPause}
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
                onClick={handleSeek}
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
