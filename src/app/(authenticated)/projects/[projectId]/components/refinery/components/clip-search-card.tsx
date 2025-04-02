"use client";

import type React from "react";
import { useRef, useState, useEffect } from "react";
import Image from "next/image";
import type { Confidence } from "@/enums/confidence";
import ConfidenceTag from "@/components/confidence-tag";
import { formatTimeSecond } from "@/lib/utils";
import { useDrag } from "react-dnd";
import { DRAG_TYPE_CLIP_SEARCH_CARD } from "../types/dnd-types";
import assetsService from "@/services/assets.service";
import type { Asset } from "@/types/asset";
import { Button } from "@/components/ui/button";
import { XIcon, PlayIcon, PauseIcon } from "lucide-react";

interface ClipSearchCardProps {
  assetId: number;
  title: string;
  thumbnail: string;
  startTime: number;
  endTime: number;
  confidence: Confidence;
  overview: string;
  className?: string;
  onReplace?: () => void;
}

const placeholderClip = "/default-thumbnail.jpg";

export default function ClipSearchCard({
  assetId,
  title,
  thumbnail,
  startTime,
  endTime,
  confidence,
  overview,
  className,
  onReplace,
}: Readonly<ClipSearchCardProps>) {
  const [{ isDragging }, dragRef] = useDrag({
    type: DRAG_TYPE_CLIP_SEARCH_CARD,
    item: {
      assetId: assetId,
      startTime: startTime,
      endTime: endTime,
      overview: overview,
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
    canDrag: () => !isLoading && !asset,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [asset, setAsset] = useState<Asset | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);

  const fetchAsset = (assetId: number) => {
    if (isLoading || asset) return;
    setIsLoading(true);
    assetsService.getAssetById(assetId).then((res) => {
      if (res) {
        setAsset(res);
      }
      setIsLoading(false);
    });
  };

  const opacity = isDragging ? 0.5 : 1;
  const clipDuration = endTime - startTime;

  // Play video from startTime
  const handlePlay = () => {
    if (videoRef.current) {
      // If video has reached or passed endTime, reset to startTime
      if (videoRef.current.currentTime >= endTime) {
        videoRef.current.currentTime = startTime;
      }
      // If video is before startTime, set to startTime
      else if (videoRef.current.currentTime < startTime) {
        videoRef.current.currentTime = startTime;
      }

      videoRef.current.play();
      setIsPlaying(true);
    }
  };

  // Pause video
  const handlePause = () => {
    if (videoRef.current) {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  // Toggle play/pause
  const togglePlayPause = () => {
    if (isPlaying) {
      handlePause();
    } else {
      handlePlay();
    }
  };

  // Update progress and check if we've reached endTime
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const currentTime = videoRef.current.currentTime;

      // Calculate progress as a percentage of the clip duration
      const clipProgress = ((currentTime - startTime) / clipDuration) * 100;
      setProgress(Math.max(0, Math.min(100, clipProgress)));

      // If we've reached or passed endTime, pause the video
      if (currentTime >= endTime) {
        handlePause();
        videoRef.current.currentTime = startTime;
        setProgress(0);
      }
    }
  };

  // Set up video when asset is loaded
  useEffect(() => {
    if (asset && videoRef.current) {
      videoRef.current.currentTime = startTime;
    }
  }, [asset, startTime]);

  // Handle seeking in the progress bar
  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (videoRef.current && asset) {
      const progressBar = e.currentTarget;
      const rect = progressBar.getBoundingClientRect();
      const clickPosition = (e.clientX - rect.left) / rect.width;

      // Calculate the time based on the clip duration
      const seekTime = startTime + clipDuration * clickPosition;

      // Ensure we stay within the clip boundaries
      videoRef.current.currentTime = Math.max(
        startTime,
        Math.min(endTime, seekTime),
      );

      // Update progress
      setProgress(clickPosition * 100);
    }
  };

  return (
    <div
      ref={dragRef as unknown as React.RefObject<HTMLDivElement>}
      className={`bg-neutral-800 rounded-md overflow-hidden hover:bg-neutral-700/50 transition-colors border border-neutral-700 ${className ?? ""}`}
      style={{ opacity }}
    >
      <div
        className="relative w-full aspect-[9/16]"
        onClick={() => fetchAsset(assetId)}
      >
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="animate-spin h-8 w-8 border-2 border-neutral-400 rounded-full border-t-transparent"></div>
          </div>
        )}
        {!isLoading && asset && (
          <>
            <video
              src={asset?.variants?.full?.video_url}
              className="absolute inset-0 w-full h-full object-cover"
              ref={videoRef}
              onTimeUpdate={handleTimeUpdate}
            />

            {/* Custom video controls */}
            <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-2 z-10">
              {/* Play/Pause button */}
              <Button
                size="icon"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePlayPause();
                }}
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

              {/* Progress bar */}
              <div
                className="mt-2 h-1 bg-neutral-600 rounded cursor-pointer"
                onClick={handleSeek}
              >
                <div
                  className="h-full bg-white rounded"
                  style={{ width: `${progress}%` }}
                />
              </div>

              {/* Time display */}
              <div className="flex justify-between text-xs text-white mt-1">
                <span>{formatTimeSecond(startTime)}</span>
                <span>{formatTimeSecond(endTime)}</span>
              </div>
            </div>

            {/* Close button */}
            <Button
              variant="ghost"
              className="absolute top-2 left-0 z-10 text-black"
              onClick={(e) => {
                e.stopPropagation();
                setAsset(null);
                setIsPlaying(false);
              }}
            >
              <XIcon className="h-4 w-4" />
            </Button>
          </>
        )}
        {!isLoading && !asset && (
          <>
            <Image
              src={thumbnail || "/placeholder.svg"}
              alt={title}
              className="object-cover"
              fill
              sizes="(max-width: 768px) 100vw, 300px"
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = placeholderClip;
              }}
            />
            <div className="absolute bottom-0 left-0 right-0 bg-black/50 px-2 py-4">
              <div className="flex justify-between items-center">
                <div className="space-y-1">
                  <h3 className="text-white font-medium text-xs line-clamp-1">
                    {title.length > 12 ? `${title.slice(0, 10)}...` : title}
                  </h3>
                  <div className="text-white text-xs">
                    {`${formatTimeSecond(startTime)} : ${formatTimeSecond(endTime)}`}
                  </div>
                </div>
                <ConfidenceTag confidence={confidence} />
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
