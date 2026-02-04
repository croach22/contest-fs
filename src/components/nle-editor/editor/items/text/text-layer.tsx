import { useContext, useMemo } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  TextItemEditingContext,
  TextItemHoverPreviewContext,
} from "../../context-provider";
import { turnFontStyleIntoCss } from "../../inspector/controls/font-style-controls/font-style-controls";
import { FontInfoContext } from "../../utils/text/font-info";
import { loadFontFromTextItem } from "../../utils/text/load-font-from-text-item";
import {
  resolveTextBackground,
  resolveTextShadow,
} from "../../utils/text/text-style";
import {
  calculateFadeInOpacity,
  calculateFadeOutOpacity,
} from "../video/calculate-fade";
import { overrideTextItemWithHoverPreview } from "./override-text-item-with-hover-preview";
import { CanvasTextEditor } from "./text-editor";
import { TextItem } from "./text-item-type";

export const TextLayer = ({
  item: itemWithoutHoverPreview,
}: {
  item: TextItem;
}) => {
  if (itemWithoutHoverPreview.type !== "text") {
    throw new Error("Item is not a text");
  }

  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const textItemHoverPreview = useContext(TextItemHoverPreviewContext);
  const item = useMemo(
    () =>
      overrideTextItemWithHoverPreview({
        textItem: itemWithoutHoverPreview,
        hoverPreview: textItemHoverPreview,
      }),
    [itemWithoutHoverPreview, textItemHoverPreview],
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

  const backgroundColor = useMemo(
    () =>
      resolveTextBackground({
        color: item.backgroundColor,
        opacity: item.backgroundOpacity,
      }),
    [item.backgroundColor, item.backgroundOpacity],
  );

  const textShadow = useMemo(
    () =>
      resolveTextShadow({
        color: item.shadowColor,
        opacity: item.shadowOpacity,
        blur: item.shadowBlur,
        offsetX: item.shadowOffsetX,
        offsetY: item.shadowOffsetY,
      }),
    [
      item.shadowColor,
      item.shadowOpacity,
      item.shadowBlur,
      item.shadowOffsetX,
      item.shadowOffsetY,
    ],
  );

  const context = useContext(FontInfoContext);
  const textItemEditing = useContext(TextItemEditingContext);

  loadFontFromTextItem({
    fontFamily: item.fontFamily,
    fontVariant: item.fontStyle.variant,
    fontWeight: item.fontStyle.weight,
    fontInfosDuringRendering: context[item.fontFamily] ?? null,
  });

  if (item.id === textItemEditing) {
    return <CanvasTextEditor item={item} />;
  }

  return (
    <div
      dir={item.direction}
      style={{
        fontSize: item.fontSize,
        color: item.color,
        lineHeight: String(item.lineHeight),
        letterSpacing: `${item.letterSpacing}px`,
        left: item.left,
        top: item.top,
        width: item.width,
        height: item.height,
        position: "absolute",
        whiteSpace: "pre-wrap",
        display: "block",
        fontFamily: item.fontFamily,
        ...turnFontStyleIntoCss(item.fontStyle),
        overflow: "visible",
        wordWrap: "break-word",
        boxSizing: "border-box",
        userSelect: "none",
        textAlign: item.align,
        opacity,
        transform: `rotate(${item.rotation}deg)`,
        backgroundColor,
        textShadow,
        WebkitTextStroke: item.strokeWidth
          ? `${item.strokeWidth}px ${item.strokeColor}`
          : "0",
        paintOrder: "stroke",
      }}
    >
      {item.text}
    </div>
  );
};
