import React, { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { SpriteSheet, sheetForTime } from "@/utils/trickplay";

interface KeyframeTileProps {
  sheets: SpriteSheet[];
  time: number;
  className?: string;
  style?: React.CSSProperties;
  preserveTileAspect?: boolean;
}

export default function KeyframeTile({
  sheets,
  time,
  className,
  style,
  preserveTileAspect = false,
}: KeyframeTileProps) {
  /* pick the correct sheet for this timestamp */
  const { sheet, idx } = sheetForTime(time, sheets);

  const col = idx % sheet.cols;
  const row = Math.floor(idx / sheet.cols);
  const stepX = 100 / (sheet.cols - 1);
  const stepY = 100 / (sheet.rows - 1);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [forcedWidth, setForcedWidth] = useState<number | null>(null);
  const frameAspect = useMemo(() => {
    if (!sheet.h) {
      return 1;
    }
    return sheet.w / sheet.h;
  }, [sheet.h, sheet.w]);

  useEffect(() => {
    if (!preserveTileAspect) {
      return;
    }

    const element = wrapperRef.current;
    if (!element || typeof ResizeObserver === "undefined") {
      return;
    }

    const updateWidth = () => {
      if (!wrapperRef.current) return;
      const height = wrapperRef.current.clientHeight;
      if (!height) return;
      const calculatedWidth = height * frameAspect;
      setForcedWidth((prev) =>
        prev && Math.abs(prev - calculatedWidth) < 0.5 ? prev : calculatedWidth,
      );
    };

    updateWidth();
    const observer = new ResizeObserver(() => updateWidth());
    observer.observe(element);

    return () => observer.disconnect();
  }, [frameAspect, preserveTileAspect]);

  const combinedStyle = useMemo(() => {
    const base: React.CSSProperties = {
      ...style,
      position: "relative",
      overflow: "hidden",
    };

    if (preserveTileAspect && forcedWidth !== null) {
      base.width = forcedWidth;
      base.flex = "0 0 auto";
    }

    return base;
  }, [style, preserveTileAspect, forcedWidth]);

  return (
    <div
      ref={wrapperRef}
      className={cn("relative overflow-hidden", className)}
      style={combinedStyle}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url("${sheet.url}")`,
          backgroundSize: `${sheet.cols * 100}% ${sheet.rows * 100}%`,
          backgroundPosition: `${col * stepX}% ${row * stepY}%`,
          backgroundRepeat: "no-repeat",
          height: "100%",
          width: "100%",
        }}
      />
    </div>
  );
}
