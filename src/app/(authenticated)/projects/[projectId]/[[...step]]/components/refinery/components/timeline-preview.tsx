"use client";

import React from "react";
import { type FC, useState, useEffect, useRef, RefObject } from "react";
import { type ProjectClip } from "@/types/project";
import { Asset } from "@/types/asset";
import { getAssetUrl } from "@/lib/utils";
import { TIMELINE_PADDING } from "./timeline";

interface TimelinePreviewProps {
  clips: ProjectClip[];
  assets: Asset[];
  totalDuration: number;
  timelineContainerRef: RefObject<HTMLDivElement>;
  timelineRulerRef: RefObject<HTMLDivElement>;
  timelineClipsRef: RefObject<HTMLDivElement>;
  effectivePixelsPerSecond: number;
}

const TimelinePreview: FC<TimelinePreviewProps> = ({
  clips,
  assets,
  totalDuration,
  timelineContainerRef,
  timelineRulerRef,
  timelineClipsRef,
  effectivePixelsPerSecond,
}) => {
  const [currentTime, setCurrentTime] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [videoDimensions, setVideoDimensions] = useState({
    width: 0,
    height: 0,
  });
  const timelinePreviewRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const currentClip = clips[currentIndex];
  const currentUrl = currentClip
    ? getAssetUrl(currentClip.asset_id, assets)
    : null;

  const handleLoadedVideoMetadata = () => {
    if (!videoRef.current) return;
    const maxWidth = 60;
    const maxHeight = 60;
    const { videoWidth, videoHeight } = videoRef.current;
    const aspectRatio = videoWidth / videoHeight;
    if (aspectRatio > 1) {
      // landscape
      setVideoDimensions({
        width: maxWidth,
        height: videoHeight * (maxWidth / videoWidth),
      });
    } else {
      // portrait
      setVideoDimensions({
        width: videoWidth * (maxHeight / videoHeight),
        height: maxHeight,
      });
    }
  };

  // Update video when currentClip changes
  useEffect(() => {
    if (!videoRef.current || !currentClip || !currentUrl) return;
    const video = videoRef.current;

    if (!video || !video.src || video.src !== currentUrl) {
      video.src = currentUrl;
      video.load();
      video.volume = 0;
      video.currentTime = currentClip.start_time;
    }
  }, [currentClip, currentUrl]);

  // Update video when currentTime prop changes
  useEffect(() => {
    if (!videoRef.current || !currentClip) return;
    // Find which clip contains the current time
    let accumulatedTime = 0;
    let targetClip = 0;
    let timeInClip = currentTime;

    for (let i = 0; i < clips.length; i++) {
      const clipDuration = clips[i].end_time - clips[i].start_time;
      if (accumulatedTime + clipDuration > currentTime) {
        targetClip = i;
        timeInClip = currentTime - accumulatedTime + clips[i].start_time;
        break;
      }
      accumulatedTime += clipDuration;
    }

    // Switch clip if needed
    if (targetClip !== currentIndex) {
      setCurrentIndex(targetClip);
    } else {
      // Only update if time has changed significantly
      const timeDiff = Math.abs(videoRef.current.currentTime - timeInClip);
      if (timeDiff > 0.1) {
        videoRef.current.currentTime = timeInClip;
      }
    }
  }, [currentTime, clips, currentIndex, currentClip, totalDuration]);

  // Update time & preview position on mouse movement
  useEffect(() => {
    const container = timelineContainerRef.current;
    const timelineRulerContainer = timelineRulerRef.current;
    const previewContainer = timelinePreviewRef.current;
    const timelineClipsContainer = timelineClipsRef.current;
    if (
      !container ||
      !timelineRulerContainer ||
      !previewContainer ||
      !timelineClipsContainer
    )
      return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const minX = TIMELINE_PADDING;
      const maxX =
        timelineClipsContainer.getBoundingClientRect().right - rect.left;
      const clampedX = Math.max(minX, Math.min(maxX, mouseX));
      previewContainer.style.transform = `translateX(${clampedX - videoDimensions.width / 2}px)`;

      const time =
        (e.clientX -
          timelineRulerContainer.getBoundingClientRect().left -
          TIMELINE_PADDING) /
        effectivePixelsPerSecond;
      const clampedTime = Math.max(0, Math.min(totalDuration, time));
      setCurrentTime(clampedTime);
    };

    const handleMouseEnter = () => {
      previewContainer.style.display = "flex";
    };

    const handleMouseLeave = () => {
      previewContainer.style.display = "none";
    };

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseenter", handleMouseEnter);
    container.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseenter", handleMouseEnter);
      container.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [
    timelineContainerRef,
    timelineRulerRef,
    effectivePixelsPerSecond,
    videoDimensions.width,
    timelineClipsRef,
    totalDuration,
  ]);

  useEffect(() => {
    if (!videoRef.current || !currentClip || !currentUrl) return;

    const video = videoRef.current;

    if (video.src !== currentUrl) {
      video.src = currentUrl;
      video.load();
    }
    video.volume = 0;
    video.currentTime = currentClip.start_time;
  }, [currentClip, currentUrl]);

  return (
    <div
      ref={timelinePreviewRef}
      className="fixed bottom-12 border border-neutral-800 rounded-md shadow-md bg-neutral-900 z-10 flex justify-center items-center"
      style={{
        display: "none",
        transform: "translateX(-100%)",
        width: `${videoDimensions.width}px`,
        height: `${videoDimensions.height}px`,
      }}
    >
      <video
        ref={videoRef}
        className="w-full h-full object-contain"
        onLoadedMetadata={handleLoadedVideoMetadata}
      />
    </div>
  );
};

export default TimelinePreview;
