import { useMemo, useState, useCallback } from "react";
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
    fps,
    item.audioFadeInDurationInSeconds,
    item.audioFadeOutDurationInSeconds,
    item.durationInFrames,
    item.decibelAdjustment,
  ]);

  const asset = useAssetFromItem(item);
  const preferredSrc = usePreferredLocalUrl(asset);
  const isBlob = preferredSrc.startsWith("blob:");

  // If blob errored, fall back to remote URL
  const src =
    hasBlobError && isBlob && asset.remoteUrl ? asset.remoteUrl : preferredSrc;

  // Handle audio playback errors - if blob is corrupted, delete it and retry with remote URL
  const handleAudioError = useCallback(
    async (error: Error) => {
      console.error(
        "Audio playback error:",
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
