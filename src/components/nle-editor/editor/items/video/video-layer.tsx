import React, { useMemo, useState, useCallback } from "react";
import { OffthreadVideo, useCurrentFrame, useVideoConfig } from "remotion";
import KeyframeTile from "@/components/keyframe-tile";
import { useSpriteSheets } from "@/hooks/use-sprites";
import { RequireCachedAsset } from "../../caching/require-cached-asset";
import { usePreferredLocalUrl } from "../../utils/find-asset-by-id";
import { useAssetFromItem } from "../../utils/use-context";
import { usePlayerScrubContext } from "../../context/player-scrub-context";
import { volumeFn } from "../../utils/volume-fn";
import { deleteCachedAsset } from "../../caching/indexeddb";
import {
  calculateFadeInOpacity,
  calculateFadeOutOpacity,
} from "./calculate-fade";
import { VideoItem } from "./video-item-type";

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
  const [hasBlobError, setHasBlobError] = useState(false);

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
  const preferredSrc = usePreferredLocalUrl(asset);
  const isBlob = preferredSrc.startsWith("blob:");

  // If blob errored, fall back to remote URL
  const src =
    hasBlobError && isBlob && asset.remoteUrl ? asset.remoteUrl : preferredSrc;

  const playerScrubContext = usePlayerScrubContext();

  // Handle video playback errors - if blob is corrupted, delete it and retry with remote URL
  const handleVideoError = useCallback(
    async (error: Error) => {
      console.error(
        "Video playback error:",
        error.message,
        "for asset:",
        asset.id,
      );

      // If this was a blob URL error, delete the corrupted cache and retry with remote
      if (isBlob && !hasBlobError) {
        console.log("Deleting corrupted blob cache for asset:", asset.id);
        try {
          await deleteCachedAsset({ assetId: asset.id });
          setHasBlobError(true); // Trigger re-render with remote URL
        } catch (deleteError) {
          console.error("Failed to delete corrupted cache:", deleteError);
        }
      }
    },
    [asset.id, isBlob, hasBlobError],
  );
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

  return (
    <div style={outerStyle}>
      <RequireCachedAsset asset={asset}>
        <OffthreadVideo
          crossOrigin={isBlob ? undefined : "anonymous"}
          pauseWhenBuffering
          useWebAudioApi
          volume={volume}
          trimBefore={startFrom}
          src={src}
          style={innerStyle}
          muted={trackMuted}
          playbackRate={item.playbackRate}
          onError={handleVideoError}
        />
      </RequireCachedAsset>
    </div>
  );
};
