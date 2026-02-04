import { colorWithAlpha } from "../color";

export const resolveTextBackground = ({
  color,
  opacity,
}: {
  color?: string;
  opacity?: number;
}): string => {
  if (opacity === undefined || opacity <= 0) {
    return "transparent";
  }
  const resolvedColor = color && color.trim().length > 0 ? color : "#000000";
  return colorWithAlpha(resolvedColor, opacity);
};

export const resolveTextShadow = ({
  color,
  opacity,
  blur,
  offsetX,
  offsetY,
}: {
  color?: string;
  opacity?: number;
  blur?: number;
  offsetX?: number;
  offsetY?: number;
}): string => {
  if (!opacity || opacity <= 0) {
    return "none";
  }

  const resolvedBlur = blur ?? 0;
  const resolvedOffsetX = offsetX ?? 0;
  const resolvedOffsetY = offsetY ?? 0;

  if (resolvedBlur === 0 && resolvedOffsetX === 0 && resolvedOffsetY === 0) {
    return "none";
  }

  const resolvedColor = color && color.trim().length > 0 ? color : "#000000";
  return `${resolvedOffsetX}px ${resolvedOffsetY}px ${resolvedBlur}px ${colorWithAlpha(
    resolvedColor,
    opacity,
  )}`;
};
