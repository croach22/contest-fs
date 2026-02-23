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
import NextImage from "next/image";
import {
  ImageIcon,
  Music2Icon,
  PauseIcon,
  PlayIcon,
  XIcon,
} from "lucide-react";
import { sheetForTime } from "@/utils/trickplay";
import { useSpriteSheets } from "@/hooks/use-sprites";
import { SearchMode } from "@/types/search";
import { getEmptyImage } from "react-dnd-html5-backend";
import {
  clearDragPreviewMeta,
  setDragPreviewMeta,
} from "@/lib/drag-preview-meta";
import {
  DEFAULT_IMAGE_DURATION_SEC,
  getAssetDurationSeconds,
  getAssetMediaKind,
  getPreferredImageDimensions,
  getPreferredMediaUrl,
  getPreferredThumbnailUrl,
} from "@/lib/media-asset";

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
  fileType?: string;
  isViewing: boolean;
  setIsViewing: (playing: boolean) => void;
  draggable?: boolean;
  isProcessing?: boolean;
  dragDatabaseId?: number | null;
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
  fileType,
  isViewing,
  setIsViewing,
  draggable = true,
  isProcessing = false,
  dragDatabaseId,
}: Readonly<ClipSearchCardProps>) {
  const mediaKind = useMemo(
    () => getAssetMediaKind(fileType, variants),
    [fileType, variants],
  );
  const isVideo = mediaKind === "video" || mediaKind === "unknown";
  const fallbackDuration = useMemo(() => {
    const derivedDuration = getAssetDurationSeconds({
      variants,
      file_type: fileType ?? "",
      video_duration_ms: null,
    });
    if (derivedDuration > 0) {
      return derivedDuration;
    }
    return mediaKind === "image" ? DEFAULT_IMAGE_DURATION_SEC : 4;
  }, [fileType, mediaKind, variants]);
  const clipDuration = useMemo(() => {
    const explicitDuration = endTime - startTime;
    if (explicitDuration > 0) {
      return explicitDuration;
    }
    return fallbackDuration;
  }, [endTime, fallbackDuration, startTime]);

  const dropUrl = useMemo(() => {
    if (mediaKind === "image" || mediaKind === "audio") {
      return getPreferredMediaUrl(variants, mediaKind) ?? "";
    }
    return getPreferredMediaUrl(variants, "video") ?? "";
  }, [mediaKind, variants]);
  const thumbnailUrl = useMemo(() => {
    return (
      getPreferredThumbnailUrl(variants) ??
      (mediaKind === "image" ? getPreferredMediaUrl(variants, "image") : null)
    );
  }, [mediaKind, variants]);
  const imageDimensions = useMemo(() => {
    return mediaKind === "image" ? getPreferredImageDimensions(variants) : null;
  }, [mediaKind, variants]);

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
    collect: (monitor) => ({ isDragging: monitor.isDragging() }),
    canDrag: () => draggable && !isProcessing && Boolean(dropUrl),
  }));

  useEffect(() => {
    preview(getEmptyImage(), { captureDraggingState: true });
  }, [preview]);

  const { data: sheets } = useSpriteSheets(
    isVideo ? (variants?.hls?.trickplay?.video_url ?? "") : "",
  );

  const [hoverPct, setHoverPct] = useState(0);
  const [isHover, setIsHover] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  const playerRef = useRef<ReactPlayer>(null);

  const opacity = isDragging ? 0.5 : 1;

  const onNativeDragStart = (event: React.DragEvent<HTMLDivElement>) => {
    if (!dropUrl) return;
    try {
      setDragPreviewMeta({ durationSec: clipDuration });
      const payload = JSON.stringify({
        url: dropUrl,
        filename: title || `asset-${assetId}`,
        ...(typeof (dragDatabaseId ?? assetId) === "number"
          ? { databaseId: dragDatabaseId ?? assetId }
          : {}),
        startTime,
        endTime,
        durationSec: clipDuration,
        mediaKind,
        imageDimensions,
        thumbnailUrl,
        trickplayUrl: isVideo
          ? (variants?.hls?.trickplay?.video_url ?? null)
          : null,
      });

      event.dataTransfer.setData(
        "application/x-remotion-remote-asset",
        payload,
      );
      event.dataTransfer.effectAllowed = "copy";
      if (event.dataTransfer.setDragImage) {
        const transparent = new Image();
        transparent.src =
          "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==";
        event.dataTransfer.setDragImage(transparent, 0, 0);
      }
    } catch {
      // noop
    }
  };

  const onNativeDragEnd = () => {
    clearDragPreviewMeta();
  };

  const bgStyleForTime = useCallback(
    (timeInSeconds: number) => {
      if (!sheets) return {};
      const { sheet, idx } = sheetForTime(timeInSeconds, sheets);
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

  const baseTime = isHover ? startTime + hoverPct * clipDuration : startTime;
  const spriteStyle = sheets ? bgStyleForTime(baseTime) : {};
  const useVideoHoverScrubFallback =
    isVideo && !isViewing && isHover && !sheets && Boolean(dropUrl);

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const { left, width } = event.currentTarget.getBoundingClientRect();
    const pct = Math.min(Math.max((event.clientX - left) / width, 0), 1);
    setHoverPct(pct);
    if (!sheets && !isViewing && playerRef.current) {
      try {
        playerRef.current.seekTo(startTime + pct * clipDuration, "seconds");
      } catch {
        // ignore seek errors for remote previews
      }
      return;
    }
    if (!sheets) return;
  };

  const onProgress = ({ playedSeconds }: { playedSeconds: number }) => {
    if (!isViewing) return;
    const pct = ((playedSeconds - startTime) / clipDuration) * 100;
    setProgress(Math.max(0, Math.min(100, pct)));
    if (pct >= 100) {
      onEnded();
    }
  };

  const onPlayPause = (event: React.MouseEvent) => {
    event.stopPropagation();
    setIsPlaying((playing) => !playing);
  };

  const onSeekBar = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!playerRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const pct = (event.clientX - rect.left) / rect.width;
    playerRef.current.seekTo(startTime + pct * clipDuration, "seconds");
    setProgress(pct * 100);
  };

  const onEnded = () => {
    setIsPlaying(false);
    setIsViewing(false);
    setProgress(0);
  };

  const renderCardFooter = ({
    titleText,
    metaText,
  }: {
    titleText: string;
    metaText?: string;
  }) => {
    return (
      <div className="absolute bottom-0 left-0 right-0 min-h-[58px] bg-neutral-950/80 backdrop-blur-sm px-2 py-2 z-20 rounded-b-md border-t border-white/10">
        <div className="text-[11px] leading-4 text-neutral-300 min-h-4">
          {metaText ?? ""}
        </div>
        <h3 className="text-white font-medium text-sm leading-5 line-clamp-1">
          {titleText}
        </h3>
      </div>
    );
  };

  const renderVideoContent = (containerClass = "") => (
    <div
      className={cn(
        "relative w-full aspect-[9/16] cursor-pointer flex items-center justify-center bg-black",
        containerClass,
      )}
      onPointerEnter={() => setIsHover(true)}
      onPointerLeave={() => setIsHover(false)}
      onPointerMove={onPointerMove}
      onClick={(event) => {
        event.stopPropagation();
        setIsViewing(true);
        setIsPlaying(true);
      }}
    >
      {!isViewing &&
        (sheets ? (
          <div className="w-full rounded-md" style={spriteStyle} />
        ) : useVideoHoverScrubFallback ? (
          <ReactPlayer
            ref={playerRef}
            url={dropUrl}
            playing={false}
            muted={true}
            width="100%"
            height="100%"
            className="absolute inset-0 object-cover rounded-md"
            config={{
              file: { attributes: { preload: "metadata", playsInline: true } },
            }}
            onReady={(player) => {
              try {
                player.seekTo(startTime, "seconds");
              } catch {
                // ignore
              }
            }}
          />
        ) : thumbnailUrl ? (
          <div className="relative h-full w-full rounded-md overflow-hidden">
            <NextImage
              src={thumbnailUrl}
              alt=""
              aria-hidden
              fill
              className="h-full w-full object-cover"
              sizes="(max-width: 640px) 100vw, 176px"
            />
          </div>
        ) : (
          <div className="w-full rounded-md" style={spriteStyle} />
        ))}
      {isViewing && (
        <ReactPlayer
          ref={playerRef}
          url={variants.hls?.p720?.video_url ?? dropUrl}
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
      {!isViewing && (
        <>
          {renderCardFooter({
            titleText: title || `asset-${assetId}`,
            metaText: `${formatTimeSecond(startTime)} - ${formatTimeSecond(endTime)}`,
          })}
          {isHover && (
            <div
              className="absolute top-0 bottom-0 w-[2px] bg-blue-300/50 pointer-events-none"
              style={{ left: `${hoverPct * 100}%` }}
            />
          )}
        </>
      )}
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
                onClick={(event) => {
                  event.stopPropagation();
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
          <Button
            variant="ghost"
            className="absolute top-2 left-0 z-10 text-white"
            onClick={(event) => {
              event.stopPropagation();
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

  const renderImageOrAudioContent = () => {
    if (mediaKind === "audio") {
      return (
        <div className="relative w-full aspect-[9/16] bg-gradient-to-b from-neutral-800 to-neutral-950 rounded-md flex items-center justify-center p-3">
          <div className="flex items-center justify-center">
            <div className="size-16 rounded-full bg-neutral-700/80 flex items-center justify-center">
              <Music2Icon className="size-8 text-neutral-100" />
            </div>
          </div>
          {renderCardFooter({
            titleText: title || `asset-${assetId}`,
            metaText: formatTimeSecond(clipDuration),
          })}
        </div>
      );
    }

    return (
      <div className="relative w-full aspect-[9/16] rounded-md overflow-hidden bg-neutral-900">
        {thumbnailUrl ? (
          <>
            <NextImage
              src={thumbnailUrl}
              alt=""
              aria-hidden
              fill
              className="h-full w-full object-cover scale-110 blur-xl opacity-35"
              sizes="(max-width: 640px) 100vw, 176px"
            />
            <div className="absolute inset-0 bg-black/35" />
            <NextImage
              src={thumbnailUrl}
              alt={title}
              fill
              className="h-full w-full object-contain p-2"
              sizes="(max-width: 640px) 100vw, 176px"
            />
          </>
        ) : (
          <div className="h-full w-full flex items-center justify-center">
            <ImageIcon className="size-8 text-neutral-300" />
          </div>
        )}
        {renderCardFooter({
          titleText: title || `asset-${assetId}`,
          metaText: "Image",
        })}
      </div>
    );
  };

  return (
    <div
      ref={dragRef as unknown as React.RefObject<HTMLDivElement>}
      className={cn(
        "bg-neutral-800 rounded-md overflow-hidden hover:bg-neutral-700/50 transition-colors border border-neutral-700 relative",
        className ?? "",
      )}
      draggable={Boolean(dropUrl) && !isProcessing}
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
        transcript.length > 0 &&
        isVideo ? (
        <div className="flex flex-row items-stretch">
          <div className="flex-shrink-0 w-44">{renderVideoContent()}</div>
          <div className="w-px bg-neutral-600 self-stretch" />
          <div className="flex-1 min-w-0 bg-neutral-600">
            <div className="flex h-full px-2 py-2 overflow-y-auto items-center text-white text-small">
              <span className="whitespace-pre-line">
                &quot;{transcript}&quot;
              </span>
            </div>
          </div>
        </div>
      ) : isVideo ? (
        renderVideoContent()
      ) : (
        renderImageOrAudioContent()
      )}
    </div>
  );
}
