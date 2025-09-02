import React from "react";
import { cn } from "@/lib/utils";
import { SpriteSheet, sheetForTime } from "@/utils/trickplay";

interface KeyframeTileProps {
  sheets: SpriteSheet[];
  time: number;
  className?: string;
  style?: React.CSSProperties;
}

export default function KeyframeTile({
  sheets,
  time,
  className,
  style,
}: KeyframeTileProps) {
  /* pick the correct sheet for this timestamp */
  const { sheet, idx } = sheetForTime(time, sheets);

  const col = idx % sheet.cols;
  const row = Math.floor(idx / sheet.cols);
  const stepX = 100 / (sheet.cols - 1);
  const stepY = 100 / (sheet.rows - 1);

  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{
        ...style,
        backgroundImage: `url("${sheet.url}")`,
        backgroundSize: `${sheet.cols * 100}% ${sheet.rows * 100}%`,
        backgroundPosition: `${col * stepX}% ${row * stepY}%`,
        backgroundRepeat: "no-repeat",
        height: "100%",
      }}
    />
  );
}
