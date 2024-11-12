"use client";
import React, {useRef, useState } from "react";
import { Icon } from "@iconify/react";
import RangeSlider from "react-range-slider-input";
import "react-range-slider-input/dist/style.css";
import { useRouter } from "next/navigation";
import ReactPlayer from "react-player";
import { formatDate, formatTimeSecond } from "../../../lib/utils";
import SearchBar from "../../../components/searchbar/page";

// Static Data Mockup
const DEFAULT_RESOLUTION = 1080;
const STATIC_VIDEO_DETAILS = {
  filename: "sample-video.mp4",
  created_time: "2023-11-11",
  variants: {
    p720: {
      video_url: "https://sample-videos.com/video123/mp4/720/big_buck_bunny_720p_1mb.mp4",
    },
  },
  segments: [
    { start_time: 10, end_time: 20, text: "Sample segment 1" },
    { start_time: 30, end_time: 40, text: "Sample segment 2" },
  ],
  transcript: "This is a sample transcript for the video content.",
};

const VideoDetails = () => {
  const router = useRouter();

  const [showTrimOptions, setShowTrimOptions] = useState(false);
  const [videoDuration, setVideoDuration] = useState(0);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(10);
  const [isProcessing, setIsProcessing] = useState(false);
  const [playedSeconds, setPlayedSeconds] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [localTags, setLocalTags] = useState<string[]>([]);
  const [segments, setSegments] = useState(STATIC_VIDEO_DETAILS.segments || []);

  const videoRef = useRef<ReactPlayer | null>(null);

  const highlightedPoints = segments?.map((item) => ({ time: item?.start_time })) || [];
  const [sliderMin, setSliderMin] = useState(0);
  const [sliderMax, setSliderMax] = useState(10);

  const handleTrimClick = () => {
    setShowTrimOptions(true);
    const videoElement = videoRef.current?.getInternalPlayer();
    if (videoElement) {
      const videoDuration = videoElement.duration;
      setVideoDuration(videoDuration || 0);

      const currentTime = videoElement.currentTime;
      const newStartTime = Math.max(0, currentTime - 15);
      const newEndTime = Math.min(videoDuration, currentTime + 15);

      setStartTime(newStartTime);
      setEndTime(newEndTime);
      setSliderMin(newStartTime);
      setSliderMax(newEndTime);
      setCurrentTime(currentTime);
    }
  };

  const trimAndDownloadVideo = async () => {
    try {
      setIsProcessing(true);
      setIsProcessing(false);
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

  const handleSeekMouseUp = (second: string) => {
    videoRef.current?.seekTo(parseInt(second));
  };

  return (
    <div className="container mx-auto">
      <button className="flex items-center space-x-2 text-white text-sm py-2" onClick={() => router.back()}>
        <Icon icon="ic:round-chevron-left" className="text-2xl cursor-pointer" />
        <span>Back to search results</span>
      </button>
      <div className="flex flex-col lg:flex-row mt-9 gap-9">
        <div className="w-full !lg:w-3/5 rounded-lg shadow-lg">
          <div className="relative w-full h-auto">
            <ReactPlayer
              ref={videoRef}
              url={STATIC_VIDEO_DETAILS.variants.p720.video_url}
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
            <button
              className="mt-5 text-black px-4 py-2 rounded bg-white flex items-center gap-2"
              onClick={handleTrimClick}
            >
              <Icon icon="fluent:edit-20-regular" className="text-2xl cursor-pointer" />
              Trim then download clip
            </button>
          ) : (
            <>
              <div className="flex justify-between items-center my-4">
                <button
                  className="text-black px-4 py-2 rounded bg-white flex items-center gap-2"
                  onClick={trimAndDownloadVideo}
                  disabled={isProcessing}
                >
                  <Icon icon="iconoir:cloud-download" />
                  {isProcessing ? "Processing..." : "Download clip"}
                </button>
                <div className="flex justify-end mt-2 gap-2 items-center">
                  <span className="text-white text-sm">
                    {formatTimeSecond(startTime)} to {formatTimeSecond(endTime)}
                  </span>
                </div>
              </div>
              <RangeSlider
                className="mt-4"
                id="range-slider"
                value={[startTime, endTime]}
                min={sliderMin}
                max={sliderMax}
                step={1}
                onInput={([newStartTime, newEndTime]) => {
                  setStartTime(newStartTime);
                  setEndTime(newEndTime);
                }}
              />
              <div className="text-center mt-2 text-sm text-gray-400">
                Current position: {formatTimeSecond(currentTime)}
              </div>
            </>
          )}

          <div className="mt-4">
            <div className="mt-6">
              <p className="flex flex-col gap-2 items-center mb-6 sm:flex-row">
                <h1 className="text-2xl font-semibold">Transcript</h1>
                <span className="text-gray-400 text-xl">(refine your search to find clips)</span>
              </p>
              <p className="whitespace-pre-line leading-relaxed text-md font-light">
                {STATIC_VIDEO_DETAILS.transcript}
              </p>
            </div>
          </div>
        </div>

        <div className="w-full lg:w-2/5 ml-0 lg:ml-4 rounded-lg shadow-lg overflow-y-auto">
          <h2 className="font-bold text-lg flex flex-col items-center sm:mb-1 md:mb-1 sm:flex-col md:flex-col lg:flex-row gap-3 lg:gap-4">
            {STATIC_VIDEO_DETAILS.filename}
            <p className="text-gray-400 text-sm font-normal">
              {STATIC_VIDEO_DETAILS && formatDate(STATIC_VIDEO_DETAILS.created_time)}
            </p>
          </h2>
          <div className="mt-4">
            <SearchBar
              tags={localTags}
              placeholder={""}
              addTag={(tag) => setLocalTags([...localTags, tag])}
              removeTag={(index) => setLocalTags(localTags.filter((_, i) => i !== index))}
            />
          </div>
          <ul className="space-y-4 mt-6">
            {segments
              ?.slice()
              .sort((a, b) => a.start_time - b.start_time)
              .map((item, index) => (
                <li
                  key={index}
                  className="flex justify-between text-sm gap-2 cursor-pointer"
                  onClick={() => handleSeekMouseUp(item?.start_time)}
                >
                  <p
                    className={
                      playedSeconds >= item?.start_time && playedSeconds < item?.end_time
                        ? "text-[#F9838E]"
                        : "text-white"
                    }
                  >
                    {`"${item?.text}"`}
                  </p>
                  <span
                    className={
                      playedSeconds >= item?.start_time && playedSeconds < item?.end_time
                        ? "text-[#F9838E] underline"
                        : "text-white underline"
                    }
                  >
                    {formatTimeSecond(item?.start_time)}
                  </span>
                </li>
              ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default VideoDetails;
