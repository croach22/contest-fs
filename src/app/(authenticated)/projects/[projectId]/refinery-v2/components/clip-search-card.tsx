"use client";

import React, {
  useState,
  useRef,
  useCallback,
  useMemo,
  useEffect,
} from "react";
import ReactPlayer from "react-player";
import { cn, formatTimeSecond } from "@/lib/utils";
import { useDrag } from "react-dnd";
import type { Asset } from "@/types/asset";
import { Button } from "@/components/ui/button";
import { PauseIcon, PlayIcon, XIcon } from "lucide-react";
import { sheetForTime } from "@/utils/trickplay";
import { useSpriteSheets } from "@/hooks/use-sprites";
import { SearchMode } from "@/types/search";
import { getEmptyImage } from "react-dnd-html5-backend";
import {
  clearDragPreviewMeta,
  setDragPreviewMeta,
} from "@/lib/drag-preview-meta";

const DRAG_TYPE_CLIP_SEARCH_CARD = "DRAG_TYPE_CLIP_SEARCH_CARD";

interface ClipSearchCardProps {
  assetId: number;
  title: string;
  startTime: number;
  endTime: number;
  overview: string;
  searchMode: SearchMode;
  transcript?: string;
  className?: string;
  onReplace?: () => void;
  variants: Asset["variants"];
  isViewing: boolean;
  setIsViewing: (playing: boolean) => void;
  draggable?: boolean;
  isProcessing?: boolean;
}

export default function ClipSearchCard({
  assetId,
  title,
  startTime,
  endTime,
  overview,
  searchMode,
  transcript,
  className,
  onReplace,
  variants,
  isViewing,
  setIsViewing,
  draggable = true,
  isProcessing = false,
}: Readonly<ClipSearchCardProps>) {
  /* dnd */
  const clipDuration = endTime - startTime;
  const [{ isDragging }, dragRef, preview] = useDrag(() => ({
    type: DRAG_TYPE_CLIP_SEARCH_CARD,
    item: {
      type: DRAG_TYPE_CLIP_SEARCH_CARD,
      assetId,
      startTime,
      endTime,
      durationSec: clipDuration,
      overview,
      searchMode,
    },
    collect: (m) => ({ isDragging: m.isDragging() }),
    canDrag: () => draggable && !isProcessing,
  }));

  useEffect(() => {
    preview(getEmptyImage(), { captureDraggingState: true });
  }, [preview]);

  /* multi-sheet meta */
  const { data: sheets } = useSpriteSheets(
    variants?.hls?.trickplay?.video_url ?? "",
  );

  // component state
  const [hoverPct, setHoverPct] = useState(0); // 0-1 across card
  const [isHover, setIsHover] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const playerRef = useRef<ReactPlayer>(null);

  const opacity = isDragging ? 0.5 : 1;

  // Prefer progressive URL for native drag/drop into the NLE timeline
  const dropUrl = useMemo(() => {
    const order = ["p720", "p480", "p360", "full", "p1080", "p240"] as const;
    for (const key of order) {
      const v = variants?.[key];
      if (v?.video_url) return v.video_url as string;
    }
    return ""; // do not fall back to HLS for drag into NLE
  }, [variants]);

  const onNativeDragStart = (e: React.DragEvent<HTMLDivElement>) => {
    if (!dropUrl) return;
    try {
      setDragPreviewMeta({ durationSec: clipDuration });
      const payload = JSON.stringify({
        url: dropUrl,
        filename: title || `asset-${assetId}`,
        databaseId: assetId,
        startTime,
        endTime,
        durationSec: clipDuration,
        trickplayUrl: variants?.hls?.trickplay?.video_url ?? null,
      });

      e.dataTransfer.setData("application/x-remotion-remote-asset", payload);
      e.dataTransfer.setData("text/uri-list", dropUrl);
      e.dataTransfer.effectAllowed = "copy";
      if (e.dataTransfer.setDragImage) {
        const transparent = new Image();
        transparent.src =
          "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
        e.dataTransfer.setDragImage(transparent, 0, 0);
      }
    } catch {}
  };

  const onNativeDragEnd = () => {
    clearDragPreviewMeta();
  };

  // helper: compute bg-style for a given time (s)
  const bgStyleForTime = useCallback(
    (t: number) => {
      if (!sheets) return {};
      const { sheet, idx } = sheetForTime(t, sheets);
      const col = idx % sheet.cols;
      const row = Math.floor(idx / sheet.cols);
      const stepX = 100 / (sheet.cols - 1);
      const stepY = 100 / (sheet.rows - 1);

      return {
        backgroundImage: `url("${sheet.url}")`,
        backgroundSize: `${sheet.cols * 100}% ${sheet.rows * 100}%`,
        backgroundPosition: `${col * stepX}% ${row * stepY}%`,
        backgroundRepeat: "no-repeat",
        height: "100%",
      } as const;
    },
    [sheets],
  );

  // derived styles
  const baseTime = isHover ? startTime + hoverPct * clipDuration : startTime;
  const spriteStyle = sheets ? bgStyleForTime(baseTime) : {};

  // hover handler
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sheets) return;
    const { left, width } = e.currentTarget.getBoundingClientRect();
    const pct = Math.min(Math.max((e.clientX - left) / width, 0), 1);
    setHoverPct(pct);
  };

  const onProgress = ({ playedSeconds }: { playedSeconds: number }) => {
    if (!isViewing) return;
    const pct = ((playedSeconds - startTime) / clipDuration) * 100;
    setProgress(Math.max(0, Math.min(100, pct)));
    if (progress >= 100) {
      onEnded();
    }
  };

  const onPlayPause = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsPlaying((p) => !p);
  };

  const onSeekBar = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!playerRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    playerRef.current.seekTo(startTime + pct * clipDuration, "seconds");
    setProgress(pct * 100);
  };

  const onEnded = () => {
    setIsPlaying(false);
    setIsViewing(false);
    setProgress(0);
  };

  // Extracted video content for reuse
  const renderVideoContent = (containerClass = "") => (
    <div
      className={cn(
        "relative w-full aspect-[9/16] cursor-pointer flex items-center justify-center bg-black",
        containerClass,
      )}
      onPointerEnter={() => setIsHover(true)}
      onPointerLeave={() => setIsHover(false)}
      onPointerMove={onPointerMove}
      onClick={(e) => {
        e.stopPropagation();
        setIsViewing(true);
        setIsPlaying(true);
      }}
    >
      {/* thumbnail & hover scrub */}
      {!isViewing && <div className="w-full rounded-md" style={spriteStyle} />}
      {/* full-view player */}
      {isViewing && (
        <ReactPlayer
          ref={playerRef}
          url={variants.hls?.p720?.video_url}
          playing={isPlaying}
          muted={false}
          width="100%"
          height="100%"
          className="absolute inset-0 object-cover rounded-md"
          config={{
            file: { attributes: { preload: "auto", playsInline: true } },
          }}
          onProgress={onProgress}
          onReady={(player) => {
            player.seekTo(startTime, "seconds");
          }}
          onEnded={onEnded}
        />
      )}
      {/* title + time code */}
      {!isViewing && (
        <>
          <div className="absolute bottom-0 left-0 right-0 bg-neutral-900/60 backdrop-blur-sm p-2 z-20 rounded-b-md">
            <span className="text-white text-xs">
              {`${formatTimeSecond(startTime)} – ${formatTimeSecond(endTime)}`}
            </span>
            {title && (
              <h3 className="text-white font-medium text-xs line-clamp-1">
                {title.length > 12 ? `${title.slice(0, 10)}…` : title}
              </h3>
            )}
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
      {/* full-view controls */}
      {isViewing && (
        <>
          <div className="absolute bottom-0 left-0 right-0 bg-neutral-900/60 backdrop-blur-sm p-2 z-20 rounded-b-md">
            <Button
              size="icon"
              onClick={onPlayPause}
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
              onClick={onSeekBar}
            >
              <div
                className="h-full bg-white rounded"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-white mt-1">
              <span>
                {formatTimeSecond(
                  playerRef.current?.getCurrentTime() ?? startTime,
                )}
              </span>
              <span>{formatTimeSecond(endTime)}</span>
            </div>
          </div>
          {/* close button */}
          <Button
            variant="ghost"
            className="absolute top-2 left-0 z-10 text-white"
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
  );

  return (
    <div
      ref={dragRef as unknown as React.RefObject<HTMLDivElement>}
      className={cn(
        `bg-neutral-800 rounded-md overflow-hidden hover:bg-neutral-700/50 transition-colors border border-neutral-700 relative`,
        className ?? "",
      )}
      draggable={Boolean(dropUrl)}
      onDragStart={onNativeDragStart}
      onDragEnd={onNativeDragEnd}
      style={{ opacity }}
    >
      {isProcessing ? (
        <div className="w-full aspect-[9/16] bg-neutral-900/50 flex items-center justify-center animate-pulse">
          <span className="text-white text-xs text-center">
            Processing {title}...
          </span>
        </div>
      ) : searchMode === "conversation" &&
        transcript &&
        transcript.length > 0 ? (
        <div className="flex flex-row items-stretch">
          {/* Left: Video content */}
          <div className="flex-shrink-0 w-44">{renderVideoContent()}</div>
          {/* Divider */}
          <div className="w-px bg-neutral-600 self-stretch" />
          {/* Right: Transcript */}
          <div className="flex-1 min-w-0 bg-neutral-600">
            <div className="flex h-full px-2 py-2 overflow-y-auto items-center text-white text-small">
              <span className="whitespace-pre-line">
                &quot;{transcript}&quot;
              </span>
            </div>
          </div>
        </div>
      ) : (
        renderVideoContent()
      )}
    </div>
  );
}
