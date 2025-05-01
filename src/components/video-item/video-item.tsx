"use client";
import React, { useRef, useState, useCallback } from "react";
import Image from "next/image";
import { cn, formatDate, formatFileSize } from "@/lib/utils";
import placeholder from "../../app/assets/images/PlaceHolder-image.svg";
import type { Asset } from "@/types/asset";
import { useSpriteMeta } from '@/hooks/use-sprites';

/* sizes for the card container */
export const sizes = ["small", "medium", "large"] as const;
export type Size = (typeof sizes)[number];

interface Props {
  asset: Asset;
  size: Size;
  onClick?: () => void;
  children?: React.ReactNode;
  useScrub?: boolean;
}

export default function NewVideoItem({
  asset,
  size,
  onClick,
  children,
  useScrub = false,
}: Readonly<Props>) {
  /* sprite meta */
  const { sprite }     = useSpriteMeta(asset?.variants?.hls?.trickplay?.video_url);

  /* local state */
  const [hover, setHover]         = useState(false);
  const [cursorPct, setCursorPct] = useState(0); // 0-1 across card
  const containerRef              = useRef<HTMLDivElement>(null);

  const widthCls  =
    size === "small" ? "w-44" : size === "medium" ? "w-56" : "w-64";
  const heightCls =
    size === "small" ? "h-28" : size === "medium" ? "h-36" : "h-64";

  const totalSec =
    (asset?.variants?.p1080?.duration_in_ms ?? 0) / 1000 ||
    (sprite !== null ? sprite.cols * sprite.rows * sprite.interval
      : 1);

  const bgStyle = useCallback(
    (t: number) => {
      if (!sprite) return {};
      const isPortrait = sprite.h > sprite.w;
      const idx   = Math.floor(t / sprite.interval);
      const col   = idx % sprite.cols;
      const row   = Math.floor(idx / sprite.cols);
      const stepX = 100 / (sprite.cols - 1);
      const stepY = 100 / (sprite.rows - 1);

      return {
        backgroundImage:    `url(${sprite.url})`,
        backgroundSize:     `${sprite.cols * 100}% ${sprite.rows * 100}%`,
        backgroundPosition: `${col * stepX}% ${row * stepY}%`,
        backgroundRepeat:   "no-repeat",
        width:              !isPortrait ? "100%" : "40%",
        left:               isPortrait ? "50%"  : "0",
        transform:          isPortrait ? "translateX(-50%)" : "none",
      } as const;
    },
    [sprite],
  );

  /* thumbnail = sprite at t=0  (fallback to placeholder) */
  const thumbStyle = sprite ? bgStyle(0) : {};

  /* hover move → update cursorPct */
  const onMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!sprite) return;
      const { left, width } = e.currentTarget.getBoundingClientRect();
      const pct = Math.min(Math.max((e.clientX - left) / width, 0), 1);
      setCursorPct(pct);
    },
    [sprite],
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
        className={cn("relative w-full rounded-t-md overflow-hidden", heightCls)}
      >
        {/* 1) black reserve bg */}
        <div className="absolute inset-0 bg-black z-0" />

        {/* 2) static thumb OR sprite at t=0 */}
        {!hover && (
          sprite ? (
            <div className="absolute inset-0" style={thumbStyle} />
          ) : (
            <Image
              src={placeholder}
              alt={asset.display_name ?? asset.filename}
              fill
              className="object-cover rounded-t-md"
              sizes="(max-width:640px) 100vw, (max-width:768px) 50vw, 33vw"
            />
          )
        )}

        {/* 3) sprite hover preview */}
        {hover && sprite && (
          <div
            className="absolute inset-0 transition-opacity duration-75"
            style={bgStyle(totalSec * cursorPct)}
          />
        )}

        {/* 4) blue hover cursor */}
        {hover && sprite && (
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
