import { TikTokPage } from "@remotion/captions";
import { fitTextOnNLines } from "@remotion/layout-utils";
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { turnFontStyleIntoCss } from "../../inspector/controls/font-style-controls/font-style-controls";
import {
  resolveTextBackground,
  resolveTextShadow,
} from "../../utils/text/text-style";
import { FontStyle, TextAlign, TextDirection } from "../text/text-item-type";

export const CaptionPage: React.FC<{
  page: TikTokPage;
  captionWidth: number;
  fontFamily: string;
  fontStyle: FontStyle;
  lineHeight: number;
  letterSpacing: number;
  color: string;
  backgroundColor: string;
  backgroundOpacity: number;
  highlightColor: string;
  direction: TextDirection;
  align: TextAlign;
  fontSize: number;
  maxLines: number;
  shadowColor: string;
  shadowOpacity: number;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
  sequenceStartOffsetMs?: number;
}> = ({
  page,
  captionWidth,
  fontFamily,
  fontStyle,
  lineHeight,
  letterSpacing,
  color,
  backgroundColor,
  backgroundOpacity,
  highlightColor,
  direction,
  align,
  fontSize: desiredFontSize,
  maxLines,
  shadowColor,
  shadowOpacity,
  shadowBlur,
  shadowOffsetX,
  shadowOffsetY,
  sequenceStartOffsetMs = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeInMs = (frame / fps) * 1000 + sequenceStartOffsetMs;

  const fittedText = fitTextOnNLines({
    fontFamily,
    text: page.text,
    maxBoxWidth: captionWidth,
    maxLines: maxLines,
    maxFontSize: desiredFontSize,
  });

  const fontSize = Math.min(desiredFontSize, fittedText.fontSize);

  const resolvedBackground = resolveTextBackground({
    color: backgroundColor,
    opacity: backgroundOpacity,
  });

  const resolvedShadow = resolveTextShadow({
    color: shadowColor,
    opacity: shadowOpacity,
    blur: shadowBlur,
    offsetX: shadowOffsetX,
    offsetY: shadowOffsetY,
  });

  const style: React.CSSProperties = React.useMemo(
    () => ({
      fontSize: fontSize,
      color: "white",
      fontFamily,
      height: "100%",
      width: "100%",
      ...turnFontStyleIntoCss(fontStyle),
      lineHeight: String(lineHeight),
      letterSpacing: `${letterSpacing}px`,
      textAlign: align,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      textShadow: resolvedShadow,
    }),
    [
      fontSize,
      fontFamily,
      fontStyle,
      lineHeight,
      letterSpacing,
      align,
      resolvedShadow,
    ],
  );

  return (
    <AbsoluteFill>
      <div dir={direction} style={style}>
        <span style={{ backgroundColor: resolvedBackground }}>
          {page.tokens
            // Hide tokens that start strictly before the clipped page start
            .filter((t) => t.fromMs - page.startMs >= sequenceStartOffsetMs)
            .map((t) => {
              const startRelativeToSequence = t.fromMs - page.startMs;
              const endRelativeToSequence = t.toMs - page.startMs;

              const active =
                startRelativeToSequence <= timeInMs &&
                endRelativeToSequence > timeInMs;

              return (
                <span
                  key={t.fromMs + t.text}
                  style={{
                    display: "inline",
                    whiteSpace: "pre-wrap",
                    color: active ? highlightColor : color,
                  }}
                >
                  {t.text}
                </span>
              );
            })}
        </span>
      </div>
    </AbsoluteFill>
  );
};
