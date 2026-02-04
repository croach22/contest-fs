import { createTikTokStyleCaptions } from "@remotion/captions";
import React, { useContext, useMemo } from "react";
import { Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { CaptionAsset } from "../../assets/assets";
import { TextItemHoverPreviewContext } from "../../context-provider";
import { FontInfoContext } from "../../utils/text/font-info";
import { useLoadFontFromTextItem } from "../../utils/text/load-font-from-text-item";
import { useAssetFromAssetId } from "../../utils/use-context";
import { EditorStarterItem } from "../item-type";
import {
  calculateFadeInOpacity,
  calculateFadeOutOpacity,
} from "../video/calculate-fade";
import { CaptionPage } from "./caption-page";
import { overrideCaptionsItemWithHoverPreview } from "./override-captions-item-with-hover-preview";

export const CaptionsLayer = ({
  item: itemWithoutHoverPreview,
}: {
  item: EditorStarterItem;
}) => {
  if (itemWithoutHoverPreview.type !== "captions") {
    throw new Error("Item is not captions");
  }

  const textItemHoverPreview = useContext(TextItemHoverPreviewContext);
  const item = useMemo(() => {
    return overrideCaptionsItemWithHoverPreview(
      itemWithoutHoverPreview,
      textItemHoverPreview,
    );
  }, [itemWithoutHoverPreview, textItemHoverPreview]);

  const captionAsset = useAssetFromAssetId(item.assetId) as CaptionAsset;
  const context = useContext(FontInfoContext);

  const loaded = useLoadFontFromTextItem({
    fontFamily: item.fontFamily,
    fontVariant: item.fontStyle.variant,
    fontWeight: item.fontStyle.weight,
    fontInfosDuringRendering: context[item.fontFamily] ?? null,
  });

  const frame = useCurrentFrame();
  const { fps, durationInFrames: totalDurationInFrames } = useVideoConfig();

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
      totalDurationInFrames: totalDurationInFrames,
    });
    return inOpacity * outOpacity * item.opacity;
  }, [
    item.fadeInDurationInSeconds,
    fps,
    frame,
    item.opacity,
    totalDurationInFrames,
    item.fadeOutDurationInSeconds,
  ]);

  const style: React.CSSProperties = useMemo(() => {
    return {
      position: "absolute",
      left: item.left,
      top: item.top,
      width: item.width,
      height: item.height,
      opacity: opacity,
      transform: `rotate(${item.rotation}deg)`,
      WebkitTextStroke: item.strokeWidth
        ? `${item.strokeWidth}px ${item.strokeColor}`
        : "0",
      paintOrder: "stroke",
    };
  }, [item, opacity]);

  const { pages } = createTikTokStyleCaptions({
    captions: captionAsset.captions,
    combineTokensWithinMilliseconds: item.pageDurationInMilliseconds,
  });

  if (!loaded) {
    return null;
  }

  return (
    <div style={style} className="select-none">
      {pages.map((page, index) => {
        const nextPage = pages[index + 1] ?? null;
        const captionOffsetInSeconds = item.captionStartInSeconds;

        const rawStartFrame =
          (page.startMs / 1000) * fps - captionOffsetInSeconds * fps;
        const clampedStartFrame = Math.max(0, Math.ceil(rawStartFrame));

        // Determine natural end of this page in ms: last token end, capped by next page start
        const lastTokenEndMs = page.tokens.reduce((max, t) => {
          return Math.max(max, t.toMs);
        }, page.startMs);
        const clipStartMs = item.captionStartInSeconds * 1000;
        const clipEndMs = clipStartMs + (item.durationInFrames / fps) * 1000;
        const naturalPageEndMs = Math.min(
          nextPage ? nextPage.startMs : Number.POSITIVE_INFINITY,
          lastTokenEndMs,
        );
        const finalEndMs = Math.min(naturalPageEndMs, clipEndMs);

        const rawEndFrame =
          (finalEndMs / 1000) * fps - captionOffsetInSeconds * fps;
        const clampedEndFrame = Math.floor(
          Math.min(rawEndFrame, item.durationInFrames),
        );

        // Offset between page start and clip start in ms, used by CaptionPage timing
        const sequenceStartOffsetMs = Math.max(0, clipStartMs - page.startMs);

        const durationInFrames = clampedEndFrame - clampedStartFrame;
        if (durationInFrames <= 0) {
          return null;
        }

        return (
          <Sequence
            key={index}
            from={clampedStartFrame}
            durationInFrames={durationInFrames}
          >
            <CaptionPage
              captionWidth={item.width}
              fontFamily={item.fontFamily}
              fontStyle={item.fontStyle}
              key={index}
              page={page}
              lineHeight={item.lineHeight}
              letterSpacing={item.letterSpacing}
              color={item.color}
              backgroundColor={item.backgroundColor ?? "#000000"}
              backgroundOpacity={item.backgroundOpacity ?? 0}
              direction={item.direction}
              align={item.align}
              fontSize={item.fontSize}
              highlightColor={item.highlightColor}
              maxLines={item.maxLines}
              shadowColor={item.shadowColor ?? "#000000"}
              shadowOpacity={item.shadowOpacity ?? 0}
              shadowBlur={item.shadowBlur ?? 0}
              shadowOffsetX={item.shadowOffsetX ?? 0}
              shadowOffsetY={item.shadowOffsetY ?? 0}
              sequenceStartOffsetMs={sequenceStartOffsetMs}
            />
          </Sequence>
        );
      })}
    </div>
  );
};
