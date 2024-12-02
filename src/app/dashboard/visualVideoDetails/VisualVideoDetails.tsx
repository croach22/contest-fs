/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";
import React, { useRef, useState } from "react";
import { Icon } from "@iconify/react";
import RangeSlider from "react-range-slider-input";
import "react-range-slider-input/dist/style.css";
import { useRouter } from "next/navigation";
import ReactPlayer from "react-player";
import { formatDate, formatTime, formatTimeSecond } from "../../../lib/utils";
import { getVideoDownloadUrl } from "@/app/api/services/download";
import { videoDetailsStore } from "@/store/VideoDetailsStore";
import { observer } from "mobx-react-lite";

const DEFAULT_RESOLUTION = 1080;

const VisualVideoDetails = observer(() => {
  const router = useRouter();
  const [showTrimOptions, setShowTrimOptions] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(10);
  const [isProcessing, setIsProcessing] = useState(false);
  const [playedSeconds, setPlayedSeconds] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [segments, setSegments] = useState([]);

  const videoRef = useRef<ReactPlayer | null>(null);

  const highlightedPoints =
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    segments?.map((item:any) => ({ time: item?.start_time })) || [];
  const [sliderMin, setSliderMin] = useState(0);
  const [sliderMax, setSliderMax] = useState(10);

  const handleTrimClick = () => {
    setShowTrimOptions(true);
    const videoElement = videoRef.current?.getInternalPlayer();
    if (videoElement) {
      const videoDuration = videoElement.duration;
      setVideoDuration(videoDuration || 0);

      const currentTime = videoElement.currentTime;
      const newStartTime: number = Math.max(0, currentTime - 15);
      const newEndTime: number = Math.min(videoDuration, currentTime + 15);

      setStartTime(newStartTime);
      setEndTime(newEndTime);
      setSliderMin(newStartTime);
      setSliderMax(newEndTime);
      setCurrentTime(currentTime);
    }
  };

  const videoDetailsData = videoDetailsStore.selectedVideoData;
  const downloadVideo = async (blob: unknown) => {
    try {
      const url = window.URL.createObjectURL(blob as Blob);

      const link = document.createElement("a");
      link.style.display = "none";
      link.href = url;
      link.download =
        `${videoDetailsData.filename}-trimmed-video.mp4` || "trimmed-video.mp4";
      document.body.appendChild(link);
      link.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(link);
    } catch (error) {
      console.error("Error downloading the video:", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const trimAndDownloadVideo = async () => {
    if (!videoDetailsData) return;
    try {
      setIsProcessing(true);
      await getVideoDownloadUrl(
        videoDetailsData?.id,
        startTime,
        endTime,
        DEFAULT_RESOLUTION,
        async (blob) => {
          await downloadVideo(blob);
          setIsProcessing(false);
        },
        () => {
          console.error("Failed to get video download URL");
          setIsProcessing(false);
        },
      );
    } catch (error) {
      console.error("Error trimming video:", error);
      setIsProcessing(false);
    }
  };

  const handleDotClick = (seconds: number) => {
    if (videoRef.current) {
      videoRef.current.seekTo(seconds, "seconds");
    }
  };
  
  return (
    <div className="container mx-auto">
      <button
        className="flex items-center space-x-2 text-white text-sm py-2"
        onClick={() => router.back()}
      >
        <Icon
          icon="ic:round-chevron-left"
          className="text-2xl cursor-pointer"
        />
        <span>Back to search results</span>
      </button>
      <div className="mt-9 px-32">
        <div className="relative w-full h-auto">
          <ReactPlayer
            ref={videoRef}
            url="http://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
            controls={true}
            onProgress={(progress) => setPlayedSeconds(progress.playedSeconds)}
            style={{ pointerEvents: "auto" }}
            onDuration={(duration) => {
              setDuration(duration);
              setVideoDuration(duration);
            }}
            onReady={() => {
              const player = videoRef.current?.getInternalPlayer();
              if (player) setVideoDuration(player.duration || 0);
            }}
            className="!w-full !h-full !md:w-[680px] !md:h-[380px]"
          />
          {duration > 0 && (
            <div className="absolute bottom-[-2px] left-13 right-0 mx-auto w-full h-0.5 pointer-events-none">
              {highlightedPoints.length > 0 &&
                highlightedPoints.map((highlight, index) => {
                  const position = (highlight.time / duration) * 100;
                  return (
                    <div
                      key={index}
                      className="absolute w-2 h-2 bg-[#F9838E] rounded-full cursor-pointer pointer-events-auto z-10"
                      style={{
                        left: `${position}%`,
                        bottom: "20px",
                        transform: "translateX(-50%)",
                        zIndex: 10,
                      }}
                      onClick={() => handleDotClick(highlight.time)}
                    ></div>
                  );
                })}
            </div>
          )}
        </div>

        {!showTrimOptions ? (
          <div className="flex items-center justify-between">
            <div>
              <div className="text-2xl font-bold truncate max-w-[90%]">
                Video_Filename.Mov
              </div>
              <div className="text-sm font-normal text-[#9B9B9B]">
                <p>Uploaded by John Doe</p>
                <p>
                  {" "}
                  {formatTime(videoDetailsData?.variants?.p720?.duration_in_ms)}
                </p>
                <p>{formatDate(videoDetailsData?.created_time)}</p>
              </div>
            </div>
            <button
              className="mt-5 text-black px-4 py-2 rounded bg-white flex items-center gap-2"
              onClick={handleTrimClick}
            >
              <Icon
                icon="fluent-mdl2:trim"
                className="text-2xl cursor-pointer"
              />
              Extract clip
            </button>
          </div>
        ) : (
          <>
            <div className="flex justify-between items-center my-4">
              <div className="flex justify-end mt-2 gap-2 items-center">
                <span className="text-white text-sm">
                  {formatTimeSecond(startTime)} to {formatTimeSecond(endTime)}
                </span>
              </div>
              <button
                className="text-black px-4 py-2 rounded bg-white flex items-center gap-2"
                onClick={trimAndDownloadVideo}
                disabled={isProcessing}
              >
                <Icon icon="iconoir:cloud-download" />
                {isProcessing ? "Processing..." : "Download clip"}
              </button>
            </div>
            <RangeSlider
              className="mt-4"
              id="range-slider"
              value={[startTime, endTime]}
              min={sliderMin}
              max={sliderMax}
              step={1}
              onInput={([newStartTime, newEndTime]: [number, number]) => {
                setStartTime(newStartTime);
                setEndTime(newEndTime);
              }}
            />
            <div className="text-center mt-2 text-sm text-[#9B9B9B]">
              Drag the ends to trim clip length for export
            </div>
          </>
        )}
      </div>
    </div>
  );
});

export default VisualVideoDetails;
