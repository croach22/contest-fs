"use client";
import React, { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import RangeSlider from "react-range-slider-input";
import "react-range-slider-input/dist/style.css";
import { useRouter } from "next/navigation";
import ReactPlayer from "react-player";
import { getVideoDownloadUrl } from "@/app/api/services/download";
import { videoDetailsStore } from "@/store/VideoDetailsStore";
import { observer } from "mobx-react-lite";
import { highlightType, Words } from "@/types/videoItem";
import { useParams, useSearchParams } from "next/navigation";
import Loader from "@/components/loader";
import Image from "next/image";
import { headerDataStore } from "@/store/HeaderDataStore";
import { videoDetailsHeaderDataStore } from "@/store/VideoDetailsHeaderDataStore";
import { formatDate, formatTime, formatTimeSecond } from "@/lib/utils";
import placeholderClip from "@/app/assets/images/PlaceHolder-image.svg";
import ConfidenceTag from "@/components/confidence-tag";
import { SearchResult } from "@/interfaces/clip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const DEFAULT_RESOLUTION = 1080;

const VideoDetails = observer(() => {
  const router = useRouter();
  const [showTrimOptions, setShowTrimOptions] = useState(false);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(10);
  const [isProcessing, setIsProcessing] = useState(false);
  const [playedSeconds, setPlayedSeconds] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(
    null,
  );
  const searchParams = useSearchParams();
  const params = useParams();
  const startTimePoint = searchParams.get("startTime");
  const transcriptRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<ReactPlayer | null>(null);
  const [isReady, setIsReady] = React.useState(false);
  console.log(
    "headerDataStore?.searchResults?.results",
    headerDataStore?.searchResults?.results,
  );

  const handleTrimClick = () => {
    setShowTrimOptions(true);
    const videoElement = videoRef.current?.getInternalPlayer();
    if (videoElement) {
      const videoDuration = videoElement.duration;
      const currentTime = videoElement.currentTime;
      const newStartTime: number = Math.max(0, currentTime - 15);
      const newEndTime: number = Math.min(videoDuration, currentTime + 15);

      setStartTime(newStartTime);
      setEndTime(newEndTime);
      setSliderMin(newStartTime);
      setSliderMax(newEndTime);
    }
  };

  useEffect(() => {
    videoDetailsStore.fetchVideoDetails(+params.videoId);
    headerDataStore.setSearchResults([]);
  }, []);

  useEffect(() => {
    videoDetailsHeaderDataStore.setExternalId(
      videoDetailsStore.videoDetails.twelve_labs_id,
    );
  }, [videoDetailsStore.videoDetails]);

  const videoDetailsData = videoDetailsStore.videoDetails;
  const [sliderMin, setSliderMin] = useState(0);
  const [sliderMax, setSliderMax] = useState(10);
  const [hasWindow, setHasWindow] = useState(false);
  useEffect(() => {
    if (typeof window !== "undefined") {
      setHasWindow(true);
    }
  }, []);

  const downloadVideo = async (url: string) => {
    try {
      setIsDownloading(true);
      const response = await fetch(url);

      if (!response.ok || !response.body) {
        throw new Error("Failed to fetch the video");
      }

      const contentLength = parseInt(response.headers.get("content-length") || "0", 10);
      if (!contentLength) {
        throw new Error("Content-Length header is missing");
      }

      const reader = response.body.getReader();
      const chunks: Uint8Array[] = [];
      let loaded = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        if (value) {
          chunks.push(value);
          loaded += value.length;
          const progress = Math.floor((loaded / contentLength) * 100);
          setDownloadProgress(progress);
        }
      }

      const blob = new Blob(chunks);
      await downloadVideoBlob(blob, videoDetailsData.filename);
    } catch (error) {
      console.error("Error downloading the video:", error);
    } finally {
      setIsDownloading(false);
      setDownloadProgress(null);
    }
  };

  const downloadVideoBlob = async (blob: unknown, filename: string) => {
    const url = window.URL.createObjectURL(blob as Blob);

    try {
      const link = document.createElement("a");
      link.style.display = "none";
      link.href = url;
      link.download = filename;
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
        async (blob: unknown) => {
          await downloadVideoBlob(blob, `${videoDetailsData.filename}-trimmed-video.mp4`);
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

  /**

   * Scroll to highlighted word within the transcript container

   */

  useEffect(() => {
    const container = transcriptRef.current;

    if (container) {
      const highlightedElement: HTMLElement | null =
        container.querySelector(".highlighted");

      if (highlightedElement) {
        // Distance from container’s top to the highlighted element

        const offsetTop = highlightedElement.offsetTop - container.offsetTop;

        container.scrollTo({
          top: offsetTop - 50, // 50px offset for a little padding from the top

          behavior: "smooth",
        });
      }
    }
  }, [playedSeconds]);

  return (
    <div className="container mx-auto">
      {videoDetailsStore.loading ? (
        <div className="flex justify-center items-center h-screen">
          <Loader />
        </div>
      ) : (
        <>
          <button
            className="flex items-center space-x-2 text-white text-sm py-2"
            onClick={() => router.back()}
          >
            <Icon
              icon="ic:round-chevron-left"
              className="text-2xl cursor-pointer"
            />
            <span>Back</span>
          </button>
          <div className="flex flex-col lg:flex-row mt-9 gap-9">
            <div className="w-full lg:w-3/5 rounded-lg shadow-lg">
              <div className="relative w-full h-auto">
                {hasWindow && (
                  <ReactPlayer
                    ref={videoRef}
                    url={videoDetailsData?.variants?.p1080.video_url}
                    controls={true}
                    onProgress={(progress) =>
                      setPlayedSeconds(progress.playedSeconds)
                    }
                    style={{ pointerEvents: "auto" }}
                    onDuration={(duration) => {
                      setDuration(duration);
                    }}
                    onReady={() => {
                      if (!isReady) {
                        if (videoRef.current)
                          videoRef.current.seekTo(
                            startTimePoint ? +startTimePoint : 0,
                            "seconds",
                          );
                        setIsReady(true);
                      }
                    }}
                    className="!w-full !h-full !md:w-[680px] !md:h-[380px]"
                  />
                )}
                {duration > 0 && (
                  <div
                    className="absolute bottom-[18px] left-[13px] right-[13px] mx-auto w-[calc(100%-26px)] pointer-events-none"
                    style={{ height: "5px" }}
                  >
                    {headerDataStore?.searchResults?.results?.length > 0 &&
                      headerDataStore?.searchResults?.results?.map(
                        (highlight: highlightType, index: number) => {
                          const position = (highlight.start / duration) * 100;
                          return (
                            <div
                              key={index}
                              className="absolute w-2 h-2 bg-[#F9838E] rounded-full cursor-pointer pointer-events-auto"
                              style={{
                                left: `${position}%`,
                                bottom: "0px", // Ensures alignment within the progress bar
                                transform: "translateX(-50%)",
                                zIndex: 10,
                              }}
                              onClick={() => handleDotClick(highlight.start)}
                            ></div>
                          );
                        },
                      )}
                  </div>
                )}
              </div>

              {!showTrimOptions ? (
                <div className="flex items-center justify-between mt-5">
                  <h1 className="text-2xl font-bold text-white">Transcript</h1>
                  <div className="flex items-center gap-4">
                    <button
                      className="text-black px-4 py-2 rounded bg-white flex items-center gap-2"
                      onClick={handleTrimClick}
                    >
                      <Icon
                        icon="fluent-mdl2:trim"
                        className="text-2xl cursor-pointer"
                      />
                      Extract Clip
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger disabled={isDownloading} asChild>
                        <button 
                          className={`text-black px-4 py-2 rounded flex items-center gap-2 ${
                            isDownloading 
                              ? 'bg-gray-300 cursor-not-allowed opacity-70'
                              : 'bg-white cursor-pointer'
                          }`}
                          disabled={isDownloading}
                        >
                          {isDownloading ? (
                            <>
                              <Icon icon="eos-icons:loading" className="animate-spin text-2xl" />
                              <span>{downloadProgress}%</span>
                            </>
                          ) : (
                            <>
                              <Icon
                                icon="bytesize:download"
                                className="text-2xl"
                              />
                              Download
                            </>
                          )}
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-48 bg-white border border-gray-200">
                        <DropdownMenuItem 
                          className="text-black data-[highlighted]:bg-gray-200 cursor-pointer border-b border-black" 
                          onClick={() => downloadVideo(videoDetailsData?.variants?.full.video_url)}
                        >
                          Resolution - Full Size
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          className="text-black data-[highlighted]:bg-gray-200 cursor-pointer" 
                          onClick={() => downloadVideo(videoDetailsData?.variants?.p1080.video_url)}
                        >
                          Resolution - 1080p
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center my-4">
                    <div className="flex justify-end mt-2 gap-2 items-center">
                      <span className="text-white text-sm">
                        {formatTimeSecond(startTime)} to{" "}
                        {formatTimeSecond(endTime)}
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
              {!showTrimOptions && (
                <div
                  className="mt-6 overflow-y-auto max-h-96 segments-scrollbar"
                  ref={transcriptRef}
                >
                  <p className="text-base font-light text-[#4B4B4B]">
                    {videoDetailsData?.transcription?.words.length > 300 ? (
                      videoDetailsData.transcription.words
                        .filter(
                          (word: Words) =>
                            word.start >= playedSeconds - 10 &&
                            word.end <= playedSeconds + 10,
                        )
                        .map((word: Words, index: number) => {
                          const isHighlighted =
                            playedSeconds >= word.start - 1 &&
                            playedSeconds <= word.end + 1;
                          return (
                            <span
                              key={index}
                              className={
                                isHighlighted
                                  ? "highlighted text-white"
                                  : "text-[#4B4B4B]"
                              }
                            >
                              {word.value}{" "}
                            </span>
                          );
                        })
                    ) : (
                      <>
                        <>
                          {videoDetailsData?.transcription?.words.map(
                            (word: Words, index: number) => {
                              const isInHighlightedRange =
                                playedSeconds >= word.start - 1 &&
                                playedSeconds <= word.end + 1;

                              return (
                                <span
                                  key={index}
                                  className={
                                    isInHighlightedRange
                                      ? "highlighted text-white"
                                      : "text-[#4B4B4B]"
                                  }
                                >
                                  {word.value}{" "}
                                </span>
                              );
                            },
                          )}
                        </>
                      </>
                    )}
                  </p>
                </div>
              )}
            </div>

            <div className="w-full lg:w-2/5 ml-0 lg:ml-4 rounded-lg shadow-lg">
              <div className="flex justify-between gap-2">
                <div className="font-bold text-lg flex flex-col w-[70%] gap-1 text-white">
                  <div className="text-2xl font-bold truncate max-w-[90%]">
                    {videoDetailsData?.display_name !== null &&
                    videoDetailsData?.display_name !== ""
                      ? videoDetailsData?.display_name
                      : videoDetailsData?.filename}
                  </div>
                  <p className="text-sm font-normal text-[#9B9B9B]">
                    {formatTime(
                      videoDetailsData?.variants?.p720?.duration_in_ms,
                    )}
                  </p>
                </div>
                <h2 className="font-bold text-[#9B9B9B] flex flex-col gap-1">
                  <p className="text-sm font-normal"></p>
                  <p className="text-gray-400 text-sm font-normal">
                    {formatDate(videoDetailsData?.created_time)}
                  </p>
                </h2>
              </div>
              {headerDataStore?.searchResults?.results ? (
                showTrimOptions ? (
                  <div className="mt-6 overflow-y-scroll segments-scrollbar">
                    <p
                      className="text-base font-light text-[#4B4B4B]"
                      ref={transcriptRef}
                    >
                      {videoDetailsData?.transcription?.words.length > 300 ? (
                        videoDetailsData.transcription.words
                          .filter(
                            (word: Words) =>
                              word.start >= playedSeconds - 10 &&
                              word.end <= playedSeconds + 10,
                          )
                          .map((word: Words, index: number) => {
                            const isHighlighted =
                              playedSeconds >= word.start - 1 &&
                              playedSeconds <= word.end + 1;
                            return (
                              <span
                                key={index}
                                className={
                                  isHighlighted
                                    ? "highlighted text-white"
                                    : "text-[#4B4B4B]"
                                }
                              >
                                {word.value}{" "}
                              </span>
                            );
                          })
                      ) : (
                        <>
                          <>
                            {videoDetailsData?.transcription?.words.map(
                              (word: Words, index: number) => {
                                const isInHighlightedRange =
                                  playedSeconds >= word.start - 1 &&
                                  playedSeconds <= word.end + 1;

                                return (
                                  <span
                                    key={index}
                                    className={
                                      isInHighlightedRange
                                        ? "highlighted text-white"
                                        : "text-[#4B4B4B]"
                                    }
                                  >
                                    {word.value}{" "}
                                  </span>
                                );
                              },
                            )}
                          </>
                        </>
                      )}
                    </p>
                  </div>
                ) : (
                  <>
                    {headerDataStore.loading ? (
                      <div className="flex justify-center h-screen mt-6">
                        <Loader />
                      </div>
                    ) : !headerDataStore?.searchResults?.results ||
                      headerDataStore?.searchResults?.results.length === 0 ? (
                      <div className="text-center text-white mt-6">
                        No data available.
                      </div>
                    ) : (
                      <ul className="space-y-4 mt-6 max-h-[400px] overflow-y-scroll segments-scrollbar">
                        {headerDataStore?.searchResults?.results
                          ?.slice()
                          .sort(
                            (a: SearchResult, b: SearchResult) =>
                              a.start - b.start,
                          )
                          .filter(
                            (item: SearchResult) =>
                              item?.fileId === videoDetailsData?.id,
                          )
                          .map((item: SearchResult, index: number) => {
                            return (
                              <div
                                className={`gap-2 cursor-pointer p-3 rounded-md ${
                                  playedSeconds >= item?.start &&
                                  playedSeconds < item?.end
                                    ? "bg-[#5E5E5E]"
                                    : "bg-[#242424]"
                                }`}
                                key={index}
                              >
                                <div>
                                  <div className="flex text-white text-xs mb-3">
                                    <div className="flex gap-2">
                                      <Icon
                                        icon={`${
                                          headerDataStore.audioVisualToggle ===
                                          "Visual"
                                            ? "mdi:video-outline"
                                            : "ph:waveform"
                                        }`}
                                      />
                                      {headerDataStore.audioVisualToggle} match
                                    </div>
                                    <span className="mx-2">•</span>
                                    <ConfidenceTag
                                      confidence={item.confidence}
                                    />
                                  </div>
                                  <li
                                    onClick={() => handleDotClick(item?.start)}
                                    className="flex justify-between"
                                  >
                                    <div className="flex gap-3 min-w-[104px] min-h-[74px]">
                                      <Image
                                        src={
                                          item?.thumbnailUrl || placeholderClip
                                        }
                                        width={100}
                                        height={100}
                                        alt={item?.filename || "video_search"}
                                        className="min-w-[104px] max-h-[74px] !rounded-md object-cover"
                                      />
                                      <p className="text-white text-base">
                                        {item?.text ? `"${item.text}"` : ""}
                                      </p>
                                    </div>
                                    <span className="text-white underline text-base">
                                      {formatTimeSecond(item?.start)}
                                    </span>
                                  </li>
                                </div>
                              </div>
                            );
                          })}
                      </ul>
                    )}
                  </>
                )
              ) : null}
            </div>
          </div>
        </>
      )}
    </div>
  );
});

export default VideoDetails;
