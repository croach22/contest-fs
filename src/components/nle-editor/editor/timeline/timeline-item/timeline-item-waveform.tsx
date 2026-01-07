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
  generatePeakDataFromPrecomputed,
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

// Maximum canvas width to draw - prevents massive canvases that lock up the browser
// CSS scaleX will stretch from this width to the target width
const MAX_CANVAS_WIDTH = 4000;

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

  // Cap the canvas width to prevent huge canvases
  const canvasWidth = Math.min(width, MAX_CANVAS_WIDTH);
  // Calculate scale factor to stretch from canvas size to target size
  const scaleX = width / canvasWidth;

  useEffect(() => {
    const { current: canvasElement } = canvasRef;
    if (!canvasElement) return;

    canvasElement.width = canvasWidth;
    canvasElement.height = height;
    drawPeaks(canvasElement, peaks, color, volume, canvasWidth);
  }, [peaks, color, height, volume, canvasWidth]);

  const style = useMemo(
    (): React.CSSProperties => ({
      marginLeft: leftOffset,
      transform: scaleX !== 1 ? `scaleX(${scaleX})` : undefined,
      transformOrigin: "left",
    }),
    [leftOffset, scaleX],
  );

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

  // Get waveformIndex if available for video or audio assets
  const waveformIndex =
    (asset.type === "video" || asset.type === "audio") && asset.waveformIndex
      ? asset.waveformIndex
      : null;

  useEffect(() => {
    // Create a cache key that includes waveformIndex if available
    const cacheKey = waveformIndex
      ? `waveform:${waveformIndex.assetId}`
      : initialUrl;

    // getAudioData has its own cache, however we're storing the peak data in a separate cache
    const cached = audioPeaksCache.get(cacheKey);

    if (cached) {
      setAudioData(cached);
      return;
    }

    getAudioData(initialUrl, waveformIndex)
      .then((newAudioData) => {
        // Generate peaks from the waveform data
        // V1: May have minor drift due to chunk padding (acceptable)
        // V2: Clean single-file format with no padding
        const peakData = newAudioData.isPrecomputedPeaks
          ? generatePeakDataFromPrecomputed(newAudioData.channelWaveforms[0])
          : generateDownsampledPeakData(newAudioData.channelWaveforms[0]);

        const audioDataWithPeaks: AudioDataWithPeaks = {
          ...newAudioData,
          peakData: peakData,
        };

        audioPeaksCache.set(cacheKey, audioDataWithPeaks);
        setAudioData(audioDataWithPeaks);
      })
      // eslint-disable-next-line no-console
      .catch(console.error);
  }, [initialUrl, waveformIndex, item.id, asset]);

  if (asset.type !== "audio" && asset.type !== "video") {
    throw new Error("Asset is not an audio or video");
  }

  const waveformDurationSeconds =
    audioData?.durationInSeconds ?? asset.durationInSeconds;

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

  const startOffsetSeconds =
    item.type === "audio"
      ? item.audioStartFromInSeconds
      : item.videoStartFromInSeconds;

  const clipDurationSeconds = item.durationInFrames / fps;

  // Extract only the peaks that correspond to the visible clip portion
  const clippedPeaks = useMemo(() => {
    if (!audioData) return null;

    const peakLevel = selectPeakLevel(audioData.peakData, itemWidthPx);
    const allPeaks = peakLevel.peaks;

    const startRatio = startOffsetSeconds / waveformDurationSeconds;
    const endRatio =
      (startOffsetSeconds + clipDurationSeconds) / waveformDurationSeconds;

    const startIndex = Math.floor(startRatio * allPeaks.length);
    const endIndex = Math.ceil(endRatio * allPeaks.length);

    return allPeaks.slice(startIndex, endIndex);
  }, [
    audioData,
    itemWidthPx,
    startOffsetSeconds,
    clipDurationSeconds,
    waveformDurationSeconds,
  ]);

  if (!clippedPeaks) {
    return (
      <TimelineWaveformBackground
        waveformHeight={waveformHeight}
        trackMuted={trackMuted}
      />
    );
  }

  return (
    <TimelineWaveformBackground
      waveformHeight={waveformHeight}
      trackMuted={trackMuted}
    >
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
        peaks={clippedPeaks}
        color="grey"
        width={itemWidthPx}
        height={height}
        leftOffset={-roundedDifference}
        volume={volume}
      />
      {children}
    </TimelineWaveformBackground>
  );
};
