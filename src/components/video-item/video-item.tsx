"use client";
import React, { useRef, useState, useCallback } from "react";
import Image from "next/image";
import { cn, formatDate, formatFileSize } from "@/lib/utils";
import placeholder from "../../app/assets/images/PlaceHolder-image.svg";
import type { Asset } from "@/types/asset";
import { useSpriteSheets } from "@/hooks/use-sprites";
import { sheetForTime } from "@/utils/trickplay";
import { usePlayerScrubContext } from "@/components/nle-editor/editor/context/player-scrub-context";

/* sizes for the card container */
export const sizes = ["small", "medium", "large"] as const;
export type Size = (typeof sizes)[number];

interface Props {
  asset: Asset;
  size: Size;
  onClick?: () => void;
  children?: React.ReactNode;
  useScrub?: boolean;
  controlMainPlayer?: boolean;
}

export default function NewVideoItem({
  asset,
  size,
  onClick,
  children,
  useScrub = false,
  controlMainPlayer = false,
}: Readonly<Props>) {
  // Only use sprite sheets if scrubbing is enabled
  const { data: sheets } = useSpriteSheets(
    useScrub ? asset?.variants?.hls?.trickplay?.video_url : "",
  );
  
  // Get player control context
  const { seekToTime, isAvailable } = usePlayerScrubContext();

  // State
  const [hover, setHover] = useState(false);
  const [cursorPct, setCursorPct] = useState(0); // 0-1 across card
  const containerRef = useRef<HTMLDivElement>(null);

  const widthCls =
    size === "small" ? "w-44" : size === "medium" ? "w-56" : "w-64";
  const heightCls =
    size === "small" ? "h-28" : size === "medium" ? "h-36" : "h-64";

  /* total seconds covered by sprite sheets */
  const totalSec =
    (asset?.variants?.p1080?.duration_in_ms ?? 0) / 1000 ||
    (sheets ? sheets.at(-1)!.end : 1);

  /* background style for any second */
  const bgStyle = useCallback(
    (t: number) => {
      if (!sheets) return {};
      const { sheet, idx } = sheetForTime(t, sheets);
      const col = idx % sheet.cols;
      const row = Math.floor(idx / sheet.cols);
      const stepX = 100 / (sheet.cols - 1);
      const stepY = 100 / (sheet.rows - 1);

      return {
        backgroundImage: `url("${sheet.url}")`,
        backgroundSize: `${sheet.cols * 100}% ${sheet.rows * 100}%`,
        backgroundPosition: `${col * stepX}% ${row * stepY}%`,
        backgroundRepeat: "no-repeat",
        width: "40%",
        left: "50%",
        transform: "translateX(-50%)",
      } as const;
    },
    [sheets],
  );

  /* hover move → update cursorPct */
  const onMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!sheets) return;
      const { left, width } = e.currentTarget.getBoundingClientRect();
      const pct = Math.min(Math.max((e.clientX - left) / width, 0), 1);
      setCursorPct(pct);
      
      // Control main player if enabled
      if (controlMainPlayer && isAvailable) {
        const timeInSeconds = pct * totalSec;
        seekToTime(timeInSeconds);
      }
    },
    [sheets, controlMainPlayer, isAvailable, seekToTime, totalSec],
  );

  return (
    <div
      ref={containerRef}
      className={cn("relative shadow-xl h-fit", widthCls)}
      onClick={onClick}
      onPointerEnter={() => useScrub && setHover(true)}
      onPointerLeave={() => useScrub && setHover(false)}
      onPointerMove={useScrub ? onMove : undefined}
    >
      {/* thumbnail / scrub wrapper */}
      <div
        className={cn(
          "relative w-full rounded-t-md overflow-hidden",
          heightCls,
        )}
      >
        {/* fallback background  */}
        <div className="absolute inset-0 bg-black z-0" />

        {/* Static thumbnail */}
        {!hover && (
          <Image
            src={asset.variants?.p1080?.thumbnail_url || placeholder}
            alt={asset.display_name ?? asset.filename}
            fill
            className="object-cover rounded-t-md"
            sizes="(max-width:640px) 100vw, (max-width:768px) 50vw, 33vw"
          />
        )}

        {/* Sprite sheets for scrubbing */}
        {hover && sheets && (
          <div
            className="absolute inset-0 transition-opacity duration-75"
            style={bgStyle(totalSec * cursorPct)}
          />
        )}

        {/* Hover scrub line */}
        {hover && sheets && (
          <div
            className="absolute top-0 bottom-0 w-[2px] bg-sky-500 pointer-events-none"
            style={{ left: `${cursorPct * 100}%` }}
          />
        )}
      </div>

      {/* filename + meta */}
      <div className="p-2 bg-[#363636] rounded-b-md text-white">
        <h2 className="font-semibold truncate max-w-[80%] text-base">
          {asset.display_name ?? asset.filename}
        </h2>
        <div className="flex items-center text-[12px] mt-1 text-[#9B9B9B]">
          <span>{formatDate(asset.created_time)}</span>
          <span className="mx-2">•</span>
          <span>{formatFileSize(asset.file_size_bytes)}</span>
        </div>
      </div>

      {children}
    </div>
  );
}
