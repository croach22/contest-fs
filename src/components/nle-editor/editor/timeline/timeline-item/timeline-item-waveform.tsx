import React, { useEffect, useMemo, useRef, useState } from "react";
import { FEATURE_AUDIO_FADE_CONTROL } from "../../flags";
import { AudioItem } from "../../items/audio/audio-item-type";
import { EditorStarterItem } from "../../items/item-type";
import { VideoItem } from "../../items/video/video-item-type";
import { clsx } from "../../utils/clsx";
import { decibelToGain } from "../../utils/decibels";
import { usePreferredLocalUrl } from "../../utils/find-asset-by-id";
import { getAudioData } from "../../utils/get-audio-data";
import { getVisibleFrames } from "../../utils/get-visible-frames";
import QuickLRU from "../../utils/quick-lru";
import {
  useAssetFromItem,
  useFps,
  useTimelineContext,
} from "../../utils/use-context";
import {
  AudioDataWithPeaks,
  generateDownsampledPeakData,
  selectPeakLevel,
} from "../../utils/waveform-peak-data";
import { FadeCurve } from "./timeline-item-fade-control/fade-curve";

const CLIPPING_COLOR = "#FF7F50";

export const WAVEFORM_HEIGHT = 20;

export const getWaveformHeight = ({
  item,
  trackHeight,
}: {
  item: EditorStarterItem;
  trackHeight: number;
}) => {
  if (item.type === "audio") {
    return trackHeight;
  }

  // Type safety check, add item types that don't have a waveform here
  if (
    item.type === "video" ||
    item.type === "captions" ||
    item.type === "gif" ||
    item.type === "text" ||
    item.type === "solid" ||
    item.type === "image"
  ) {
    return WAVEFORM_HEIGHT;
  }

  throw new Error("Invalid item type: " + (item satisfies never));
};

const BAR_WIDTH = 1;
const BAR_GAP = 0;
const BAR_TOTAL = BAR_WIDTH + BAR_GAP;

/**
 * Optimized drawing function that uses pre-computed peak data
 */
function drawPeaks(
  canvas: HTMLCanvasElement,
  peaks: Float32Array,
  color: string,
  decibelAdjustment: number,
  width: number,
) {
  const ctx = canvas.getContext("2d");

  if (!ctx) return;

  // clear canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const height = canvas.height;
  const numBars = Math.ceil(width / BAR_TOTAL);

  // move expensive calculations outside the loop
  const volume = decibelToGain(decibelAdjustment);
  const isVolumeZero = volume === 0;

  // early exit if volume is zero
  if (isVolumeZero) return;

  // use Path2D for better performance with many rectangles
  const regularPath = new Path2D();
  const clippingPath = new Path2D();

  for (let barIndex = 0; barIndex < numBars; barIndex++) {
    const x = barIndex * BAR_TOTAL;

    // map bar index to peak data index
    const peakIndex = Math.floor((barIndex / numBars) * peaks.length);
    const peak = peaks[peakIndex] || 0;

    const scaledPeak = peak * volume;
    const isClipping = scaledPeak > 1;

    const barHeight = Math.max(0, Math.min(height, scaledPeak * height));

    if (barHeight === 0) continue;

    const barY = Math.round(height - barHeight);
    const roundedBarHeight = Math.round(barHeight);

    // add rectangle to regular path
    regularPath.rect(x, barY, BAR_WIDTH, roundedBarHeight);

    // add clipping indicator
    if (isClipping) {
      const clipIndicatorHeight = Math.min(2, roundedBarHeight);
      clippingPath.rect(x, barY, BAR_WIDTH, clipIndicatorHeight);
    }
  }

  // Draw all bars in two batch operations
  ctx.fillStyle = color;
  ctx.fill(regularPath);

  // Draw clipping indicators if any exist
  if (clippingPath) {
    ctx.fillStyle = CLIPPING_COLOR;
    ctx.fill(clippingPath);
  }
}

const WaveformCanvas = ({
  peaks,
  color,
  width,
  height,
  leftOffset,
  volume,
}: {
  peaks: Float32Array;
  color: string;
  width: number;
  height: number;
  leftOffset: number;
  volume: number;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const style = useMemo(() => ({ marginLeft: leftOffset }), [leftOffset]);

  useEffect(() => {
    const { current: canvasElement } = canvasRef;
    if (!canvasElement) return;

    canvasElement.width = width;
    canvasElement.height = height;

    drawPeaks(canvasElement, peaks, color, volume, width);
  }, [color, peaks, volume, width, height]);

  return (
    <canvas className="pointer-events-none" ref={canvasRef} style={style} />
  );
};

function TimelineWaveformBackground({
  children,
  waveformHeight,
  trackMuted,
}: {
  children?: React.ReactNode;
  waveformHeight: number;
  trackMuted: boolean;
}) {
  const style = useMemo(() => ({ height: waveformHeight }), [waveformHeight]);

  return (
    <div
      className="bg-editor-starter-panel group/timeline-item absolute bottom-0 flex w-full items-center overflow-hidden"
      style={style}
    >
      <div
        className={clsx("relative h-full w-full", trackMuted && "opacity-30")}
      >
        {children}
      </div>
    </div>
  );
}

const audioPeaksCache = new QuickLRU<string, AudioDataWithPeaks>({
  maxSize: 50,
});

export const TimelineItemWaveform = ({
  item,
  children,
  trackHeight,
  timelineWidth,
  roundedDifference,
  trackMuted,
}: {
  item: AudioItem | VideoItem;
  children: React.ReactNode;
  trackHeight: number;
  timelineWidth: number;
  roundedDifference: number;
  trackMuted: boolean;
}) => {
  const [audioData, setAudioData] = useState<AudioDataWithPeaks | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const { fps } = useFps();
  const { durationInFrames } = useTimelineContext();
  const visibleFrames = getVisibleFrames({
    fps: fps,
    totalDurationInFrames: durationInFrames,
  });
  const pixelsPerFrame = timelineWidth / visibleFrames;

  const asset = useAssetFromItem(item);

  const url = usePreferredLocalUrl(asset);
  const [initialUrl] = useState(url);

  // Use Intersection Observer to detect when item is visible
  useEffect(() => {
    const element = containerRef.current;
    if (!element) {
      return;
    }

    // Check cache first - if cached, load immediately
    const cached = audioPeaksCache.get(initialUrl);
    if (cached) {
      setAudioData(cached);
      setIsVisible(true);
      return;
    }

    // Only observe if not cached (lazy load)
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting) {
          setIsVisible(true);
          // Disconnect after first visibility to avoid re-triggering
          observer.disconnect();
        }
      },
      {
        // Start loading when item is about to enter viewport
        rootMargin: "200px", // Start loading 200px before visible
        threshold: 0.01, // Trigger as soon as any part is visible
      },
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
    };
  }, [initialUrl]);

  // Decode audio only when visible (or cached)
  useEffect(() => {
    if (!isVisible) {
      return;
    }

    // Check cache again in case it was loaded by another component
    const cached = audioPeaksCache.get(initialUrl);
    if (cached) {
      setAudioData(cached);
      return;
    }

    // Decode audio data
    getAudioData(initialUrl)
      .then((newAudioData) => {
        const peakData = generateDownsampledPeakData(
          newAudioData.channelWaveforms[0],
        );

        // Only store peak data + metadata, NOT the full channel waveforms
        // This reduces memory from ~2GB per 1.5hr video to ~few MB
        const audioDataWithPeaks: AudioDataWithPeaks = {
          sampleRate: newAudioData.sampleRate,
          durationInSeconds: newAudioData.durationInSeconds,
          numberOfChannels: newAudioData.numberOfChannels,
          resultId: newAudioData.resultId,
          isRemote: newAudioData.isRemote,
          peakData: peakData,
        };

        audioPeaksCache.set(initialUrl, audioDataWithPeaks);
        setAudioData(audioDataWithPeaks);
      })
      // eslint-disable-next-line no-console
      .catch(console.error);
  }, [isVisible, initialUrl]);

  if (asset.type !== "audio" && asset.type !== "video") {
    throw new Error("Asset is not an audio or video");
  }

  // Total frames in the underlying media
  const totalFrames =
    (asset.type === "audio"
      ? asset.durationInSeconds
      : asset.durationInSeconds) * fps;

  const waveformWidthPx = (totalFrames / item.playbackRate) * pixelsPerFrame;

  const startOffsetFrames =
    item.type === "audio"
      ? item.audioStartFromInSeconds * fps
      : item.videoStartFromInSeconds * fps;

  const marginLeft =
    -(startOffsetFrames / item.playbackRate) * pixelsPerFrame -
    roundedDifference;

  const volume = item.decibelAdjustment;

  const waveformHeight = getWaveformHeight({
    item,
    trackHeight,
  });

  const itemWidthPx = item.durationInFrames * pixelsPerFrame;

  const height = getWaveformHeight({
    item,
    trackHeight,
  });

  // Calculate optimal peak level based on visual width
  const optimalPeakLevel = useMemo(() => {
    if (!audioData) return null;

    return selectPeakLevel(audioData.peakData, waveformWidthPx);
  }, [audioData, waveformWidthPx]);

  if (!optimalPeakLevel) {
    return (
      <TimelineWaveformBackground
        waveformHeight={waveformHeight}
        trackMuted={trackMuted}
      >
        <div ref={containerRef} className="absolute inset-0" />
      </TimelineWaveformBackground>
    );
  }

  return (
    <TimelineWaveformBackground
      waveformHeight={waveformHeight}
      trackMuted={trackMuted}
    >
      <div ref={containerRef} className="absolute inset-0" />
      {FEATURE_AUDIO_FADE_CONTROL && (
        <>
          <FadeCurve
            item={item}
            height={waveformHeight}
            width={itemWidthPx}
            fadeType="audio"
          />
        </>
      )}
      <WaveformCanvas
        peaks={optimalPeakLevel.peaks}
        color="grey"
        width={waveformWidthPx}
        height={height}
        leftOffset={marginLeft}
        volume={volume}
      />
      {children}
    </TimelineWaveformBackground>
  );
};
