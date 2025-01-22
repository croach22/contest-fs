/* eslint-disable react-hooks/exhaustive-deps */
import React, { useEffect, useRef, useState } from "react";
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile } from '@ffmpeg/util';
import { formatTimeSecond } from '@/lib/utils';
import RangeSlider from "react-range-slider-input";
import "react-range-slider-input/dist/style.css";
import { Icon } from '@iconify/react/dist/iconify.js';
import ReactPlayer from 'react-player';
import { parse, stringify } from 'hls-parser';
import { MediaPlaylist, MasterPlaylist } from 'hls-parser/types';

interface VideoClipperProps {
  waveformFileUrl: string;
  fileUrl: string;
  videoRef?: React.MutableRefObject<ReactPlayer | null>;
  playedSeconds?: number;
  closeClipper: () => void;
}

function VideoClipper({ waveformFileUrl, fileUrl, videoRef, playedSeconds = 0, closeClipper }: Readonly<VideoClipperProps>) {
  // FFmpeg instance, loaded state
  const [loadedWaveform, setLoadedWaveform] = useState(false);
  const ffmpegRef = useRef(new FFmpeg());

  const messageRef = useRef<HTMLParagraphElement>(null);
  const waveformRef = useRef<HTMLImageElement>(null);

  // Range slider states
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(10);
  const [sliderMin] = useState(0);
  const [sliderMax, setSliderMax] = useState(videoRef?.current?.getDuration() ?? 1);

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
      confirmed = window.confirm('Are you sure you want to go back? The video clip is still processing.');
    }

    if (confirmed) {
      closeClipper();
    }
  };

  // Load FFmpeg
  const load = async () => {
    const ffmpeg = ffmpegRef.current;

        ffmpeg.on('log', ({ message }: { message: string }) => {
      if (!messageRef.current) return;
      messageRef.current.innerHTML = message;
    });

    await ffmpeg.load({
      coreURL: '/ffmpeg/ffmpeg-core.js',
      wasmURL: '/ffmpeg/ffmpeg-core.wasm',
    });

    // Just fetch once to ensure it’s valid.
    // await fetchFile(waveformFileUrl);
    await fetchFile(fileUrl);
  };

  // Generate the waveform image
  const generateWaveform = async () => {
    const ffmpeg = ffmpegRef.current;
    const video = await fetchFile(waveformFileUrl);

    // Write input video
    await ffmpeg.writeFile('input.mp4', video);

    // Generate the waveform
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
      setLoadedWaveform(true);
    }
  };

  // Trim + download
  const trimAndDownloadVideo = async () => {
    setIsProcessing(true);
    await handleClip(fileUrl, startTime, endTime);
    setIsProcessing(false);
    closeClipper();
  };

  // Load on mount; generate the waveform
  useEffect(() => {
    load().then(() => {
      // generateWaveform()
    });
  }, [fileUrl]);

  // If we have a videoRef, set slider max to the video duration
  useEffect(() => {
    if (videoRef?.current) {
      setSliderMax(videoRef.current.getDuration());
    }
  }, [videoRef]);

  // Keep track of container width
  useEffect(() => {
    if (containerRef.current) {
      setWaveformWidth(containerRef.current.offsetWidth);
    }
  }, [containerRef.current]);

  // If NOT dragging, sync cursorTime from external playedSeconds
  useEffect(() => {
    if (!isDraggingCursor) {
      
      setCursorTime(playedSeconds);
    }
  }, [playedSeconds, isDraggingCursor]);

  /**
   * Called when user presses mouse down on the white cursor line
   */
  const handleCursorMouseDown = () => {
    setIsDraggingCursor(true);

    const handleMouseMove = (event: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();

      // Calculate how far from the left the user’s pointer is
      let x = event.clientX - rect.left;
      // Constrain to [0, width]
      if (x < 0) x = 0;
      if (x > rect.width) x = rect.width;

      // Convert that x to a time
      const newTime = (x / rect.width) * sliderMax;
      setCursorTime(newTime);

      // Also set the video’s playback time
      if (videoRef?.current) {
        videoRef.current.seekTo(newTime, 'seconds');
      }
    };

    const handleMouseUp = () => {
      setTimeout(() => {
        setIsDraggingCursor(false);
      // Force update the cursor time
      }, 500);
      // remove selection
      document.getSelection()?.removeAllRanges();
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    // Add listeners on the document
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleClip = async (m3u8Url: string, startTime: number, endTime: number) => {
    try {
      // 1. Create a new FFmpeg instance
      const ffmpeg = ffmpegRef.current;

      // 2. Fetch the remote M3U8
      const resp = await fetch(m3u8Url);
      if (!resp.ok) throw new Error(`Failed to fetch M3U8: ${m3u8Url}`);
      const originalM3U8Text = await resp.text();

      // 3. Parse the manifest using hls-parser
      const parsedManifest = parse(originalM3U8Text);

      let mediaPlaylist: MediaPlaylist;
      if (parsedManifest.isMasterPlaylist && parsedManifest instanceof MasterPlaylist) {
        // If it's a master, pick a variant and parse that sub-playlist.
        throw new Error('Master playlist handling is not implemented in this example.');
      } else {
        mediaPlaylist = parsedManifest as MediaPlaylist;
      }

      // 4. Find the first/last segments that intersect [startTime, endTime]
      let cumTime = 0;
      let firstIndex = -1;
      let lastIndex = -1;

      for (let i = 0; i < mediaPlaylist.segments.length; i++) {
        const seg = mediaPlaylist.segments[i];
        const segStart = cumTime;
        const segEnd = segStart + seg.duration;

        // If this segment intersects [startTime, endTime], mark it
        if (segEnd >= startTime && segStart < endTime) {
          if (firstIndex === -1) firstIndex = i;
          lastIndex = i;
        }

        cumTime = segEnd;
        if (cumTime > endTime) break;
      }

      // If none found, nothing to clip
      if (firstIndex === -1 || lastIndex === -1) {
        throw new Error('No segments intersect the requested time range.');
      }

      // 5. Expand by one segment on each side (if possible)
      if (firstIndex > 0) {
        firstIndex -= 1;
      }
      if (lastIndex < mediaPlaylist.segments.length - 1) {
        lastIndex += 1;
      }

      // 6. Slice the segments array to get the expanded set
      const neededSegments = mediaPlaylist.segments.slice(firstIndex, lastIndex + 1);

      // 7. Fetch these segments and write them to FFmpeg FS
      for (let i = 0; i < neededSegments.length; i++) {
        const seg = neededSegments[i];
        const segUrl = new URL(seg.uri, m3u8Url).href;

        const segResp = await fetch(segUrl);
        if (!segResp.ok) throw new Error(`Failed to fetch segment: ${segUrl}`);
        const segData = new Uint8Array(await segResp.arrayBuffer());

        await ffmpeg.writeFile(`seg${i}.ts`, segData);
      }

      // 8. Build a local playlist that references these segments
      const maxSegDuration = Math.ceil(Math.max(...neededSegments.map(s => s.duration)));

      const clippedMediaPlaylist: MediaPlaylist = {
        isMasterPlaylist: false,
        targetDuration: maxSegDuration,
        segments: neededSegments.map((seg, i) => ({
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
        type: 'playlist',
      };

      const clippedM3U8Text = stringify(clippedMediaPlaylist);

      // 9. Write the new M3U8 into FFmpeg FS
      await ffmpeg.writeFile('clipped.m3u8', new TextEncoder().encode(clippedM3U8Text));

      // 10. Transcode with slow/accurate seeking (ss AFTER -i)
      //     This will decode from the start of "clipped.m3u8" (which includes the prior segment)
      //     and then actually begin the output at 'startTime'.
      //     The extra next segment helps avoid partial data at the end.
      await ffmpeg.exec([
        '-i', 'clipped.m3u8',
        '-ss', String(startTime),
        '-to', String(endTime),
        '-c:v', 'libx264',
        '-c:a', 'aac',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        // You can remove copyts & avoid_negative_ts if they cause issues
        // '-copyts',
        // '-avoid_negative_ts', 'make_zero',
        'output.mp4'
      ]);

      // 11. Read back the output
      const data = await ffmpeg.readFile('output.mp4');
      const blob = new Blob([data], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);

      // Download or show the file:
      const a = document.createElement('a');
      a.href = url;
      a.download = 'clipped.mp4';
      a.click();

    } catch (err) {
      console.error('Error during clipping:', err);
      alert(`Error: ${err}`);
    }
  };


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
      <div
        ref={containerRef}
        className="mt-4 relative h-16"
      >
        {/* Waveform image (white on black) */}
        <img
          src="/default/waveform.png"
          ref={waveformRef}
          alt="waveform"
          className="w-full h-16 absolute z-0 object-cover select-none pointer-events-none"
        />

        {/* Blue highlight showing the trim region */}
        <div
          className="absolute top-0 bottom-0 pointer-events-none"
          style={{
            left: (startTime / sliderMax) * waveformWidth,
            width: ((endTime - startTime) / sliderMax) * waveformWidth,
            backgroundColor: '#5481E8',
            mixBlendMode: 'multiply',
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
          onInput={([newStartTime, newEndTime]: [number, number]) => {
            setStartTime(newStartTime);
            setEndTime(newEndTime);
          }}
        />
      </div>

      {!loadedWaveform && (
        <p ref={messageRef} className="text-center mt-2 text-xs text-[#9B9B9B]">
          Fetching waveform...
        </p>
      )}
      <p className="text-center mt-2 text-sm text-[#9B9B9B]">
        Drag the ends to trim clip length for export. You can also drag the white line to scrub the video.
      </p>
    </>
  );
}

export default VideoClipper;
