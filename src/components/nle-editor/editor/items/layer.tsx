import React, { useMemo } from "react";
import { Sequence, useVideoConfig } from "remotion";
import { useItem, useAssets } from "../utils/use-context";
import { InnerLayer } from "./inner-layer";
import { FEATURE_CACHE_ASSETS_LOCALLY } from "../flags";

export const Layer: React.FC<{
  itemId: string;
  trackMuted: boolean;
}> = ({ itemId, trackMuted }) => {
  const { fps } = useVideoConfig();
  const item = useItem(itemId);
  const { assets } = useAssets();

  const sequenceStyle: React.CSSProperties = useMemo(
    () => ({
      display: "contents",
      opacity: item.opacity,
    }),
    [item.opacity],
  );

  const styleWhilePremounted: React.CSSProperties = useMemo(
    () => ({
      display: "block",
    }),
    [],
  );

  // Determine if this item uses a remote asset
  const asset = (item.type === "video" || item.type === "audio" || item.type === "gif" || item.type === "image") 
    ? assets[item.assetId] 
    : null;
  
  const isRemoteAsset = !FEATURE_CACHE_ASSETS_LOCALLY && asset?.remoteUrl;

  // Use longer premount time for remote assets to allow buffering
  // For cached assets, 1.5s is fine. For remote, give 3s to fetch and buffer
  const premountTime = isRemoteAsset ? 3 * fps : 1.5 * fps;

  return (
    <>
      <Sequence
        key={item.id}
        from={item.from}
        style={sequenceStyle}
        durationInFrames={item.durationInFrames}
        styleWhilePremounted={styleWhilePremounted}
        premountFor={premountTime}
      >
        <InnerLayer item={item} trackMuted={trackMuted} />
      </Sequence>
    </>
  );
};
