"use client";

import React from "react";
import { type FC, useState, useEffect, useRef, RefObject } from "react";
import { type ProjectClip } from "@/types/project";
import { Asset } from "@/types/asset";
import { getAssetUrl } from "@/lib/utils";

interface TimelinePreviewProps {
  clips: ProjectClip[];
  assets: Asset[];
  totalDuration: number;
  timelineRulerRef: RefObject<HTMLDivElement>;
  effectivePixelsPerSecond: number;
}

const TimelinePreview: FC<TimelinePreviewProps> = ({
  clips,
  assets,
  totalDuration,
  timelineRulerRef,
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
    const maxWidth = 200;
    const maxHeight = 200;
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
      if (timeDiff > 0.5) {
        videoRef.current.currentTime = timeInClip;
      }
    }
  }, [currentTime, clips, currentIndex, currentClip, totalDuration]);

  // Update time & preview position on mouse movement
  useEffect(() => {
    const container = timelineRulerRef.current;
    if (!container || !timelinePreviewRef.current) return;
    const currentPreviewBuffer = timelinePreviewRef.current;
    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      currentPreviewBuffer.style.transform = `translateX(${mouseX - videoDimensions.width / 2}px)`;
      const time = mouseX / effectivePixelsPerSecond;
      setCurrentTime(time);
    };

    const handleMouseEnter = () => {
      currentPreviewBuffer.style.display = "flex";
    };

    const handleMouseLeave = () => {
      currentPreviewBuffer.style.display = "none";
    };

    container.addEventListener("mousemove", handleMouseMove);
    container.addEventListener("mouseenter", handleMouseEnter);
    container.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      container.removeEventListener("mousemove", handleMouseMove);
      container.removeEventListener("mouseenter", handleMouseEnter);
      container.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [timelineRulerRef, effectivePixelsPerSecond, videoDimensions.width]);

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
      className="fixed border-4 border-gray-800 rounded-md shadow-md bg-black z-10 flex justify-center items-center"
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
