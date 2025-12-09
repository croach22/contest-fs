import { useMemo } from "react";
import { Audio, useVideoConfig } from "remotion";
import { RequireCachedAsset } from "../../caching/require-cached-asset";
import { usePreferredLocalUrl } from "../../utils/find-asset-by-id";
import { useAssetFromItem } from "../../utils/use-context";
import { volumeFn } from "../../utils/volume-fn";
import { AudioItem } from "./audio-item-type";
import { usePrefetchVideo } from "../use-video-prefetch";
import { useLinkPreload } from "../use-link-preload";

export const AudioLayer = ({
  item,
  trackMuted,
}: {
  item: AudioItem;
  trackMuted: boolean;
}) => {
  const { fps } = useVideoConfig();
  const startFromInFrames = item.audioStartFromInSeconds * fps;

  const volume = useMemo(() => {
    return volumeFn({
      fps,
      audioFadeInDurationInSeconds: item.audioFadeInDurationInSeconds,
      audioFadeOutDurationInSeconds: item.audioFadeOutDurationInSeconds,
      durationInFrames: item.durationInFrames,
      decibelAdjustment: item.decibelAdjustment,
    });
  }, [
    fps,
    item.audioFadeInDurationInSeconds,
    item.audioFadeOutDurationInSeconds,
    item.durationInFrames,
    item.decibelAdjustment,
  ]);

  const asset = useAssetFromItem(item);
  const src = usePreferredLocalUrl(asset);
  const isRemoteAsset = src === asset.remoteUrl;

  // Prefetch remote audio to prime browser cache
  usePrefetchVideo(asset, true);
  
  // Add link preload hint for browser optimization
  useLinkPreload(isRemoteAsset ? src : null, true);

  return (
    <RequireCachedAsset asset={asset}>
      <Audio
        crossOrigin="anonymous"
        pauseWhenBuffering
        trimBefore={startFromInFrames}
        src={src}
        useWebAudioApi={!isRemoteAsset}
        volume={volume}
        playbackRate={item.playbackRate}
        muted={trackMuted}
      />
    </RequireCachedAsset>
  );
};
