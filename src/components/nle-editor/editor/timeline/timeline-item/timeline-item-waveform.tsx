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
  }, [color, peaks, volume, width, height, leftOffset]);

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

// Cache version - increment this to invalidate all cached waveforms
// v3: Support for backend waveform v2 format (single file, no padding)
const CACHE_VERSION = 'v3'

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
    // Include cache version to invalidate old cached waveforms
    const cacheKey = waveformIndex
      ? `${CACHE_VERSION}:waveform:${waveformIndex.assetId}`
      : `${CACHE_VERSION}:${initialUrl}`;

    // getAudioData has its own cache, however we're storing the peak data in a separate cache
    const cached = audioPeaksCache.get(cacheKey);

    if (cached) {
      setAudioData(cached);
      return;
    }

    getAudioData(initialUrl, waveformIndex)
      .then((newAudioData) => {
        const waveformVersion = waveformIndex?.version ?? 1;

        let finalChannelWaveforms = newAudioData.channelWaveforms;
        let finalDuration = newAudioData.durationInSeconds;

        // V1 format needs padding trimming, V2 format is already correct
        if (waveformVersion === 1 && waveformIndex) {
          // Legacy chunked format: Trim padding from last chunk
          const trueDuration = waveformIndex.durationSec;
          const paddedDuration = newAudioData.durationInSeconds;
          const nonPaddedRatio = trueDuration / paddedDuration;

          // Trim each channel's waveform to exclude padding
          finalChannelWaveforms = newAudioData.channelWaveforms.map((channel) => {
            const trimLength = Math.floor(channel.length * nonPaddedRatio);
            return channel.slice(0, trimLength);
          });

          finalDuration = trueDuration;
        }

        // Generate peaks from the (possibly trimmed) waveform data
        const peakData = newAudioData.isPrecomputedPeaks
          ? generatePeakDataFromPrecomputed(finalChannelWaveforms[0])
          : generateDownsampledPeakData(finalChannelWaveforms[0]);

        const audioDataWithPeaks: AudioDataWithPeaks = {
          ...newAudioData,
          channelWaveforms: finalChannelWaveforms,
          durationInSeconds: finalDuration,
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

  // IMPORTANT: Determine the TRUE duration of the audio/video
  // Priority:
  // 1. audioData.durationInSeconds - now correctly trimmed (padding removed during load)
  // 2. waveformIndex.durationSec - authoritative source
  // 3. asset.durationInSeconds - fallback if nothing else available
  const waveformDurationSeconds = audioData?.durationInSeconds ?? waveformIndex?.durationSec ?? asset.durationInSeconds;
  
  // Total frames in the waveform data
  const totalFrames = waveformDurationSeconds * fps;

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
    if (!audioData) return null

    return selectPeakLevel(audioData.peakData, waveformWidthPx)
  }, [audioData, waveformWidthPx])

  if (!optimalPeakLevel) {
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
