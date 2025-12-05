import React, { useMemo } from "react";
import { OffthreadVideo, useCurrentFrame, useVideoConfig, getRemotionEnvironment } from "remotion";
import KeyframeTile from "@/components/keyframe-tile";
import { useSpriteSheets } from "@/hooks/use-sprites";
import { RequireCachedAsset } from "../../caching/require-cached-asset";
import { usePreferredLocalUrl } from "../../utils/find-asset-by-id";
import { useAssetFromItem } from "../../utils/use-context";
import { usePlayerScrubContext } from "../../context/player-scrub-context";
import { volumeFn } from "../../utils/volume-fn";
import {
  calculateFadeInOpacity,
  calculateFadeOutOpacity,
} from "./calculate-fade";
import { VideoItem } from "./video-item-type";
import { HlsVideo } from "./hls-video";

export const VideoLayer = ({
  item,
  trackMuted,
}: {
  item: VideoItem;
  trackMuted: boolean;
}) => {
  if (item.type !== "video") {
    throw new Error("Item is not a video");
  }

  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const volume = useMemo(() => {
    return volumeFn({
      fps,
      audioFadeInDurationInSeconds: item.audioFadeInDurationInSeconds,
      audioFadeOutDurationInSeconds: item.audioFadeOutDurationInSeconds,
      durationInFrames: item.durationInFrames,
      decibelAdjustment: item.decibelAdjustment,
    });
  }, [
    item.audioFadeInDurationInSeconds,
    item.audioFadeOutDurationInSeconds,
    item.decibelAdjustment,
    item.durationInFrames,
    fps,
  ]);

  const asset = useAssetFromItem(item);
  const src = usePreferredLocalUrl(asset);
  const playerScrubContext = usePlayerScrubContext();
  const isRendering = getRemotionEnvironment().isRendering;
  
  // Use HLS in preview mode if available, otherwise fall back to cached/remote URL
  const shouldUseHls = !isRendering && asset.type === 'video' && !!asset.hlsUrl;
  const videoSrc = shouldUseHls && asset.hlsUrl ? asset.hlsUrl : src;
  const isScrubbingThisItem =
    playerScrubContext.overlayState.isVisible &&
    playerScrubContext.overlayState.itemId === item.id &&
    !!playerScrubContext.overlayState.trickplayUrl;

  const { data: previewSheets } = useSpriteSheets(
    isScrubbingThisItem
      ? playerScrubContext.overlayState.trickplayUrl || undefined
      : undefined,
  );

  const opacity = useMemo(() => {
    const inOpacity = calculateFadeInOpacity({
      currentFrame: frame,
      fadeInDurationInSeconds: item.fadeInDurationInSeconds,
      framesPerSecond: fps,
    });
    const outOpacity = calculateFadeOutOpacity({
      currentFrame: frame,
      fadeOutDurationInSeconds: item.fadeOutDurationInSeconds,
      framesPerSecond: fps,
      totalDurationInFrames: durationInFrames,
    });
    return inOpacity * outOpacity * item.opacity;
  }, [
    item.fadeInDurationInSeconds,
    fps,
    frame,
    item.opacity,
    durationInFrames,
    item.fadeOutDurationInSeconds,
  ]);

  const innerStyle: React.CSSProperties = useMemo(() => {
    return {
      objectFit: "fill",
      width: item.width,
      height: item.height,
      borderRadius: item.borderRadius,
    };
  }, [item]);

  const outerStyle: React.CSSProperties = useMemo(() => {
    return {
      position: "absolute",
      left: item.left,
      top: item.top,
      transform: `rotate(${item.rotation}deg)`,
      opacity,
      ...innerStyle,
    };
  }, [innerStyle, item.left, item.top, item.rotation, opacity]);

  const startFrom = item.videoStartFromInSeconds * fps;

  if (isScrubbingThisItem && previewSheets) {
    return (
      <div style={outerStyle}>
        <KeyframeTile
          sheets={previewSheets}
          time={playerScrubContext.overlayState.currentTime}
          style={innerStyle}
        />
      </div>
    );
  }

  if (isScrubbingThisItem && !previewSheets) {
    return <div style={outerStyle} />;
  }

  // HLS playback in preview mode
  if (shouldUseHls) {
    return (
      <div style={outerStyle}>
        <HlsVideo
          crossOrigin="anonymous"
          trimBefore={startFrom}
          src={videoSrc}
          style={innerStyle}
          muted={trackMuted}
          playbackRate={item.playbackRate}
          playerRef={playerScrubContext.playerRef}
        />
      </div>
    );
  }

  // Standard OffthreadVideo for rendering or when HLS is not available
  return (
    <div style={outerStyle}>
      <RequireCachedAsset asset={asset}>
        <OffthreadVideo
          crossOrigin="anonymous"
          pauseWhenBuffering
          useWebAudioApi
          volume={volume}
          trimBefore={startFrom}
          src={src}
          style={innerStyle}
          muted={trackMuted}
          playbackRate={item.playbackRate}
        />
      </RequireCachedAsset>
    </div>
  );
};
