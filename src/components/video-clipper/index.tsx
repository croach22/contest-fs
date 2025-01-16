/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useRef, useState } from "react";
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { formatTimeSecond } from '@/lib/utils';
import RangeSlider from "react-range-slider-input";
import "react-range-slider-input/dist/style.css";
import { Icon } from '@iconify/react/dist/iconify.js';
import Image from 'next/image';
import ReactPlayer from 'react-player';

interface VideoClipperProps {
  fileUrl: string;
  videoRef?: React.MutableRefObject<ReactPlayer | null>;
  playedSeconds?: number;
  closeClipper: () => void;
}

function VideoClipper({ fileUrl, videoRef, playedSeconds = 0, closeClipper }: Readonly<VideoClipperProps>) {

  // FFmpeg instance, loaded state
  const [loaded, setLoaded] = useState(false);
  const ffmpegRef = useRef(new FFmpeg());

  const messageRef = useRef<HTMLParagraphElement>(null);
  const waveformRef = useRef<HTMLImageElement>(null);

  // Range slider states
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(10);
  const [sliderMin] = useState(0);
  const [sliderMax, setSliderMax] = useState(videoRef?.current?.getDuration() ?? 1);

  // Processing state
  const [isProcessing, setIsProcessing] = useState(false);

  // For measuring the waveform container’s width (to map time → px)
  const containerRef = useRef<HTMLDivElement>(null);
  const [waveformWidth, setWaveformWidth] = useState(0);

  // ──────────────────────────────────────────────────────────────────────────────
  //  1) Load FFmpeg, then mark “loaded”
  // ──────────────────────────────────────────────────────────────────────────────
  const load = async () => {
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
    const ffmpeg = ffmpegRef.current;

    ffmpeg.on('log', ({ message }) => {
      if (!messageRef.current) return;
      messageRef.current.innerHTML = message;
    });

    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });

    // Just fetch it once to ensure it’s valid. We’ll actually write it in generateWaveform.
    await fetchFile(fileUrl);
  };

  // ──────────────────────────────────────────────────────────────────────────────
  //  2) Generate the waveform image
  // ──────────────────────────────────────────────────────────────────────────────
  const generateWaveform = async () => {
    const ffmpeg = ffmpegRef.current;
    const video = await fetchFile(fileUrl);

    // Write input video
    await ffmpeg.writeFile('input.mp4', video);

    // Generate the waveform in white on black
    await ffmpeg.exec([
      '-i', 'input.mp4',
      '-filter_complex', 'showwavespic=s=640x120:colors=#94938F',
      '-frames:v', '1',
      'output.png',
    ]);

    // Read the result
    const data = await ffmpeg.readFile('output.png');
    const url = URL.createObjectURL(new Blob([data]));

    if (waveformRef.current) {
      waveformRef.current.setAttribute('src', url);
      setLoaded(true);
    }
  };

  // ──────────────────────────────────────────────────────────────────────────────
  //  3) Trim + download
  // ──────────────────────────────────────────────────────────────────────────────
  const trimAndDownloadVideo = async () => {
    setIsProcessing(true);
    const ffmpeg = ffmpegRef.current;
    const video = await fetchFile(fileUrl);

    await ffmpeg.writeFile('input.mp4', video);
    await ffmpeg.exec([
      '-i', 'input.mp4',
      '-ss', startTime.toString(),
      '-to', endTime.toString(),
      'output.mp4',
    ]);

    const data = await ffmpeg.readFile('output.mp4');
    const url = URL.createObjectURL(new Blob([data]));

    const a = document.createElement('a');
    a.href = url;
    a.download = 'output.mp4';
    a.click();

    setIsProcessing(false);
    closeClipper();
  };

  // ──────────────────────────────────────────────────────────────────────────────
  //  4) Load on mount; generate the waveform
  // ──────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    load().then(() => generateWaveform());
  }, [fileUrl]);

  // ──────────────────────────────────────────────────────────────────────────────
  //  5) If we have a videoRef, set slider max to the video duration
  // ──────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (videoRef?.current) {
      setSliderMax(videoRef.current.getDuration());
    }
  }, [videoRef]);


  // ──────────────────────────────────────────────────────────────────────────────
  //  7) Measure the container’s width
  // ──────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (containerRef.current) {
      setWaveformWidth(containerRef.current.offsetWidth);
    }
  }, [containerRef.current]);

  useEffect(() => {
  }, [playedSeconds]);

  return (
    <>
      {/* Top section: times & download button */}
      <div className="flex justify-between items-center my-4">
        <div className="flex justify-end mt-2 gap-2 items-center">
          <span className="text-white text-sm">
            {formatTimeSecond(startTime)} to {formatTimeSecond(endTime)}
          </span>
        </div>
        <div className='flex gap-2'>
          <button
            className="text-black px-4 py-2 rounded bg-white flex items-center gap-2"
            onClick={closeClipper}
            disabled={isProcessing}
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
      <div
        ref={containerRef}
        className="mt-4 relative h-16" 
        // ensure you have a black background behind the waveform
        style={{ position: 'relative' }}
      >
        {/* Waveform image (white on black) */}
        <Image
          src="/default/waveform.png"
          ref={waveformRef}
          onError={() => waveformRef.current?.setAttribute('src', '/default/waveform.png')}
          alt="waveform"
          width={1000}
          height={64}
          className="w-full h-16 absolute z-0 object-cover select-none pointer-events-none"
        />

        {/* Pink overlay: use mix-blend-mode so black stays black, white becomes pink */}
        <div
          className="absolute top-0 bottom-0 pointer-events-none"
          style={{
            left: startTime / sliderMax * waveformWidth,
            width: (endTime - startTime) / sliderMax * waveformWidth,
            backgroundColor: '#5481E8',
            mixBlendMode: 'multiply',
          }}
        />

        {/* Red vertical line for the current playback time */}
        <div
          className="absolute -top-2 w-[2px] bg-white rounded-full z-50 pointer-events-none h-20"
          style={{
            left: playedSeconds / sliderMax * waveformWidth,
          }}
        />

        {/* RangeSlider on top */}
        <RangeSlider
          className="absolute z-30 w-full top-0 bottom-0"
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
      </div>

      { !loaded && (
        <p ref={messageRef} className="text-center mt-2 text-xs text-[#9B9B9B]">
          Fetching waveform...
        </p>
      )}
      <p className="text-center mt-2 text-sm text-[#9B9B9B]">
        Drag the ends to trim clip length for export
      </p>
    </>
  );
}

export default VideoClipper;
