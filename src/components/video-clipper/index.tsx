/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useRef, useState } from "react";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile } from "@ffmpeg/util";
import { formatTimeSecond } from "@/lib/utils";
import RangeSlider from "react-range-slider-input";
import "react-range-slider-input/dist/style.css";
import { Icon } from "@iconify/react/dist/iconify.js";
import ReactPlayer from "react-player";

import { parse, stringify } from "hls-parser";
import { MediaPlaylist, MasterPlaylist, Segment } from "hls-parser/types";
import Image from "next/image";

interface VideoClipperProps {
  fileUrl: string;
  videoRef?: React.MutableRefObject<ReactPlayer | null>;
  playedSeconds?: number;
  closeClipper: () => void;
}

function VideoClipper({
  fileUrl,
  videoRef,
  playedSeconds = 0,
  closeClipper,
}: Readonly<VideoClipperProps>) {
  // FFmpeg instance, loaded state
  const ffmpegRef = useRef(new FFmpeg());

  const messageRef = useRef<HTMLParagraphElement>(null);

  // Range slider states
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(10);
  const [sliderMin] = useState(0);
  const [sliderMax, setSliderMax] = useState(
    videoRef?.current?.getDuration() ?? 1,
  );

  // “Cursor” for playback position
  const [cursorTime, setCursorTime] = useState(playedSeconds);
  const [isDraggingCursor, setIsDraggingCursor] = useState(false);

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);

  // For measuring the waveform container’s width (to map time → px)
  const containerRef = useRef<HTMLDivElement>(null);
  const [waveformWidth, setWaveformWidth] = useState(0);

  // on 'Go Back' button click, show an alert to confirm
  const alertBeforeClosing = () => {
    let confirmed = true;
    if (isProcessing) {
      confirmed = window.confirm(
        "Are you sure you want to go back? The video clip is still processing.",
      );
    }

    if (confirmed) {
      closeClipper();
    }
  };

  // 1. Load FFmpeg
  const load = async () => {
    const ffmpeg = ffmpegRef.current;

    ffmpeg.on("log", ({ message }: { message: string }) => {
      if (messageRef.current) {
        messageRef.current.innerHTML = message;
      }
    });

    await ffmpeg.load({
      coreURL: "/ffmpeg/ffmpeg-core.js",
      wasmURL: "/ffmpeg/ffmpeg-core.wasm",
    });

    // Fetch the M3U8 once to ensure it’s valid (optional)
    await fetchFile(fileUrl);
  };

  // 3. The “fast approach” clip => segment-level copy
  const trimAndDownloadVideo = async () => {
    setIsProcessing(true);

    try {
      const ffmpeg = ffmpegRef.current;
      const mediaPlaylist = await fetchAndParseM3U8(fileUrl);
      const neededSegments = identifySegments(
        mediaPlaylist,
        startTime,
        endTime,
      );
      await fetchSegmentsIntoFFmpeg(ffmpeg, neededSegments, fileUrl);
      await buildAndWriteM3U8(ffmpeg, neededSegments);
      await copySegmentsToMP4(ffmpeg);
      downloadMP4(ffmpeg);
    } catch (error) {
      console.error("Fast clip error:", error);
      alert(`Error: ${error}`);
    } finally {
      setIsProcessing(false);
      closeClipper();
    }
  };

  const fetchAndParseM3U8 = async (fileUrl: string): Promise<MediaPlaylist> => {
    const resp = await fetch(fileUrl);
    if (!resp.ok) throw new Error(`Failed to fetch M3U8: ${fileUrl}`);
    const originalM3U8Text = await resp.text();

    const parsedManifest = parse(originalM3U8Text);
    if (
      parsedManifest.isMasterPlaylist &&
      parsedManifest instanceof MasterPlaylist
    ) {
      throw new Error(
        "Master playlist handling not implemented in this snippet.",
      );
    }
    return parsedManifest as MediaPlaylist;
  };

  const identifySegments = (
    mediaPlaylist: MediaPlaylist,
    startTime: number,
    endTime: number,
  ) => {
    let cumulativeTime = 0;
    let firstIndex = -1;
    let lastIndex = -1;

    for (let i = 0; i < mediaPlaylist.segments.length; i++) {
      const seg = mediaPlaylist.segments[i];
      const segStart = cumulativeTime;
      const segEnd = segStart + seg.duration;

      if (segEnd >= startTime && segStart < endTime) {
        if (firstIndex === -1) firstIndex = i;
        lastIndex = i;
      }

      cumulativeTime = segEnd;
      if (cumulativeTime > endTime) break;
    }
    if (firstIndex === -1 || lastIndex === -1) {
      throw new Error("No segments intersect the requested time range.");
    }

    return mediaPlaylist.segments.slice(firstIndex, lastIndex + 1);
  };

  const fetchSegmentsIntoFFmpeg = async (
    ffmpeg: FFmpeg,
    segments: Segment[],
    fileUrl: string,
  ) => {
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const segUrl = new URL(seg.uri, fileUrl).href;
      const segResp = await fetch(segUrl);
      if (!segResp.ok) throw new Error(`Failed to fetch segment: ${segUrl}`);
      const segData = new Uint8Array(await segResp.arrayBuffer());

      await ffmpeg.writeFile(`seg${i}.ts`, segData);
    }
  };

  const buildAndWriteM3U8 = async (ffmpeg: FFmpeg, segments: Segment[]) => {
    const maxSegDuration = Math.ceil(
      Math.max(...segments.map((s) => s.duration)),
    );

    const clippedMediaPlaylist: MediaPlaylist = {
      isMasterPlaylist: false,
      targetDuration: maxSegDuration,
      segments: segments.map((seg, i) => ({
        ...seg,
        uri: `seg${i}.ts`,
      })),
      endlist: true,
      mediaSequenceBase: 0,
      discontinuitySequenceBase: 0,
      prefetchSegments: [],
      renditionReports: [],
      skip: 0,
      independentSegments: true,
      type: "playlist",
    };

    const clippedM3U8Text = stringify(clippedMediaPlaylist);
    await ffmpeg.writeFile(
      "clipped.m3u8",
      new TextEncoder().encode(clippedM3U8Text),
    );
  };

  const copySegmentsToMP4 = async (ffmpeg: FFmpeg) => {
    await ffmpeg.exec(["-i", "clipped.m3u8", "-c", "copy", "output.mp4"]);
  };

  const downloadMP4 = async (ffmpeg: FFmpeg) => {
    const data = await ffmpeg.readFile("output.mp4");
    const blob = new Blob([data], { type: "video/mp4" });
    const url = URL.createObjectURL(blob);

    const filename =
      fileUrl.split("/").pop()?.replace(".m3u8", "-clip.mp4") ?? "clip.mp4";
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
  };

  // -- Lifecycle / Setup --
  useEffect(() => {
    load();
  }, [fileUrl]);

  useEffect(() => {
    if (videoRef?.current) {
      setSliderMax(videoRef.current.getDuration());
    }
  }, [videoRef]);

  useEffect(() => {
    if (containerRef.current) {
      setWaveformWidth(containerRef.current.offsetWidth);
    }
  }, [containerRef.current]);

  useEffect(() => {
    // Sync cursorTime with external playedSeconds if not dragging
    if (!isDraggingCursor) {
      setCursorTime(playedSeconds);
    }
  }, [playedSeconds, isDraggingCursor]);

  // -- Draggable Cursor Logic --
  const handleCursorMouseDown = () => {
    setIsDraggingCursor(true);

    const handleMouseMove = (event: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();

      let x = event.clientX - rect.left;
      if (x < 0) x = 0;
      if (x > rect.width) x = rect.width;

      const newTime = (x / rect.width) * sliderMax;
      setCursorTime(newTime);

      if (videoRef?.current) {
        videoRef.current.seekTo(newTime, "seconds");
      }
    };

    const handleMouseUp = () => {
      setTimeout(() => setIsDraggingCursor(false), 500);
      document.getSelection()?.removeAllRanges();
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  return (
    <>
      {/* Top section */}
      <div className="flex justify-between items-center my-4">
        <div className="flex gap-2 items-center">
          <span className="text-white text-sm">
            {formatTimeSecond(startTime)} to {formatTimeSecond(endTime)}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            className="text-black px-4 py-2 rounded bg-white flex items-center gap-2"
            onClick={alertBeforeClosing}
          >
            Go Back
          </button>
          <button
            className="text-black px-4 py-2 rounded bg-white flex items-center gap-2"
            onClick={trimAndDownloadVideo}
            disabled={isProcessing}
          >
            <Icon icon="iconoir:cloud-download" />
            {isProcessing ? "Processing..." : "Download clip"}
          </button>
        </div>
      </div>

      {/* Waveform container */}
      <div ref={containerRef} className="mt-4 relative h-16">
        <Image
          src="/default/waveform.png"
          alt="waveform"
          className="w-full h-16 absolute z-0 object-cover select-none pointer-events-none"
          height={64}
          width={1000}
        />

        {/* Blue highlight showing the trim region */}
        <div
          className="absolute top-0 bottom-0 pointer-events-none"
          style={{
            left: (startTime / sliderMax) * waveformWidth,
            width: ((endTime - startTime) / sliderMax) * waveformWidth,
            backgroundColor: "#5481E8",
            mixBlendMode: "multiply",
          }}
        />

        {/* Draggable white cursor for current playback time */}
        <div
          className="absolute -top-2 w-1 bg-white rounded-full z-50 h-20 cursor-pointer"
          style={{
            left: (cursorTime / sliderMax) * waveformWidth,
          }}
          onMouseDown={handleCursorMouseDown}
        />

        {/* RangeSlider on top for trimming */}
        <RangeSlider
          className="absolute z-30 w-full top-0 bottom-0"
          id="range-slider"
          value={[startTime, endTime]}
          min={sliderMin}
          max={sliderMax}
          step={1}
          onInput={([newStart, newEnd]: [number, number]) => {
            setStartTime(newStart);
            setEndTime(newEnd);
          }}
        />
      </div>
      <p className="text-center mt-2 text-sm text-[#9B9B9B]">
        Drag the ends to trim clip length for export.
      </p>
    </>
  );
}

export default VideoClipper;
