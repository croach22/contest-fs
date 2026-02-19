"use client";
import React, { useRef, useState, useCallback } from "react";
import Image from "next/image";
import { cn, formatDate, formatFileSize, formatTimeSecond } from "@/lib/utils";
import placeholder from "../../app/assets/images/PlaceHolder-image.svg";
import type { Asset } from "@/types/asset";
import { useSpriteSheets } from "@/hooks/use-sprites";
import { sheetForTime } from "@/utils/trickplay";
import {
  getAssetDurationSeconds,
  getAssetMediaKind,
  getPreferredThumbnailUrl,
} from "@/lib/media-asset";
import { ImageIcon, Music2Icon } from "lucide-react";

/* sizes for the card container */
export const sizes = ["small", "medium", "large"] as const;
export type Size = (typeof sizes)[number];

interface Props {
  asset: Asset;
  size: Size;
  onClick?: React.MouseEventHandler<HTMLDivElement>;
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
  const mediaKind = getAssetMediaKind(asset.file_type, asset.variants);
  const isVideo = mediaKind === "video";
  const showDurationBadge = mediaKind === "video" || mediaKind === "audio";
  const durationSec = getAssetDurationSeconds(asset);
  const thumbnailUrl = getPreferredThumbnailUrl(asset.variants) || placeholder;

  // Only use sprite sheets if scrubbing is enabled
  const { data: sheets } = useSpriteSheets(
    useScrub && isVideo
      ? (asset?.variants?.hls?.trickplay?.video_url ?? "")
      : "",
  );

  // State
  const [hover, setHover] = useState(false);
  const [cursorPct, setCursorPct] = useState(0); // 0-1 across card
  const containerRef = useRef<HTMLDivElement>(null);

  const widthCls =
    size === "small" ? "w-44" : size === "medium" ? "w-56" : "w-64";
  const heightCls =
    size === "small" ? "h-28" : size === "medium" ? "h-36" : "h-64";

  /* total seconds covered by sprite sheets */
  const totalSec = durationSec || (sheets ? sheets.at(-1)!.end : 1);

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
    },
    [sheets],
  );

  return (
    <div
      ref={containerRef}
      className={cn("relative shadow-xl h-fit", widthCls)}
      onClick={onClick}
      onPointerEnter={() => useScrub && isVideo && setHover(true)}
      onPointerLeave={() => useScrub && isVideo && setHover(false)}
      onPointerMove={useScrub && isVideo ? onMove : undefined}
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
        {!hover && mediaKind !== "audio" && (
          <Image
            src={thumbnailUrl}
            alt={asset.display_name ?? asset.filename}
            fill
            className="object-cover rounded-t-md"
            sizes="(max-width:640px) 100vw, (max-width:768px) 50vw, 33vw"
          />
        )}

        {/* Sprite sheets for scrubbing */}
        {hover && sheets && isVideo && (
          <div
            className="absolute inset-0 transition-opacity duration-75"
            style={bgStyle(totalSec * cursorPct)}
          />
        )}

        {/* Hover scrub line */}
        {hover && sheets && isVideo && (
          <div
            className="absolute top-0 bottom-0 w-[2px] bg-sky-500 pointer-events-none"
            style={{ left: `${cursorPct * 100}%` }}
          />
        )}

        {mediaKind === "audio" && (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-b from-neutral-700/90 to-neutral-900/90">
            <Music2Icon className="size-8 text-white" />
          </div>
        )}

        {mediaKind === "image" && !thumbnailUrl && (
          <div className="absolute inset-0 flex items-center justify-center bg-neutral-800">
            <ImageIcon className="size-8 text-neutral-300" />
          </div>
        )}

        {showDurationBadge && durationSec > 0 && (
          <span className="absolute right-2 bottom-2 z-10 rounded bg-black/60 px-2 py-1 text-[11px] text-white">
            {formatTimeSecond(durationSec)}
          </span>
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
