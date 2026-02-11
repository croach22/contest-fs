import { useMemo, useCallback } from "react";
import { Audio, useVideoConfig } from "remotion";
import { RequireCachedAsset } from "../../caching/require-cached-asset";
import { usePreferredLocalUrl } from "../../utils/find-asset-by-id";
import { useAssetFromItem } from "../../utils/use-context";
import { volumeFn } from "../../utils/volume-fn";
import { deleteCachedAsset } from "../../caching/indexeddb";
import { AudioItem } from "./audio-item-type";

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
  const isBlob = src.startsWith("blob:");

  // Handle audio playback errors - log and clean up corrupted cache for next time
  const handleAudioError = useCallback(
    async (error: Error) => {
      console.error(
        "Audio playback error:",
        error.message,
        "for asset:",
        asset.id,
      );

      // If this was a blob error, delete cache for next time but don't try to recover now
      if (isBlob) {
        console.log("Deleting corrupted blob cache for asset:", asset.id);
        try {
          await deleteCachedAsset({ assetId: asset.id });
          // Don't switch sources mid-playback - let validation handle it on next load
        } catch (deleteError) {
          console.error("Failed to delete corrupted cache:", deleteError);
        }
      }
    },
    [asset.id, isBlob],
  );

  return (
    <RequireCachedAsset asset={asset}>
      <Audio
        crossOrigin={isBlob ? undefined : "anonymous"}
        pauseWhenBuffering
        trimBefore={startFromInFrames}
        src={src}
        useWebAudioApi
        volume={volume}
        playbackRate={item.playbackRate}
        muted={trackMuted}
        onError={handleAudioError}
      />
    </RequireCachedAsset>
  );
};
