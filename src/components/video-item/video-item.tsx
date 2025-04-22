"use client";
import React, { useRef, useState, useCallback } from "react";
import Image from "next/image";
import ReactPlayer from "react-player";
import { cn, formatDate, formatFileSize } from "@/lib/utils";
import placeholder from "../../app/assets/images/PlaceHolder-image.svg";
import type { Asset } from "@/types/asset";

interface Props {
  asset: Asset;
  size: Size;
  onClick?: () => void;
  children?: React.ReactNode;
}
export const sizes = ["small", "medium", "large"] as const;
export type Size = (typeof sizes)[number];

export default function NewVideoItem({ asset, size, onClick, children }: Readonly<Props>) {
  /* ─────────────────────────────  state  ───────────────────────────── */
  const [hover, setHover]         = useState(false);
  const [duration, setDuration]   = useState(0);
  const [cursorPct, setCursorPct] = useState(0);         // 0‑1
  const playerRef = useRef<ReactPlayer>(null);

  /* ─────────────────────────────  helpers  ─────────────────────────── */
  const width  = size === "small" ? "w-44" : size === "medium" ? "w-56" : "w-64";
  const height = size === "small" ? "h-28" : size === "medium" ? "h-36" : "h-64";

  const onMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!playerRef.current || duration === 0) return;
      const { left, width } = e.currentTarget.getBoundingClientRect();
      const pct = Math.min(Math.max((e.clientX - left) / width, 0), 1); // clamp 0‑1
      playerRef.current.seekTo(pct, "fraction");
      setCursorPct(pct);
    },
    [duration],
  );

  /* ─────────────────────────────  render  ──────────────────────────── */
  return (
    <div
      className={cn("relative shadow-xl h-fit", width)}
      onClick={onClick}
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onPointerMove={onMove}
    >
      {/* thumbnail wrapper */}
      <div className={cn("relative w-full rounded-t-md overflow-hidden", height)}>
        {/* 1) solid black bg to reserve space */}
        <div className="absolute inset-0 bg-black z-0" />

        {/* 2) placeholder image (fades when hovering) */}
        <Image
          src={asset?.variants?.p1080?.thumbnail_url ?? placeholder}
          alt={asset.display_name ?? asset.filename}
          fill
          className={cn(
            "object-cover rounded-t-md transition-opacity duration-100",
            hover ? "opacity-0" : "opacity-100"
          )}
          sizes="(max-width:640px) 100vw, (max-width:768px) 50vw, 33vw"
        />

        {/* 3) video preview (mounted only on hover) */}
        {hover && (
          <ReactPlayer
            ref={playerRef}
            url={asset?.variants?.p720?.video_url}
            playing={false}
            muted
            controls={false}
            width="100%"
            height="100%"
            style={{ pointerEvents: "none" }}
            onDuration={setDuration}
            className="absolute inset-0 rounded-t-md object-cover transition-opacity duration-100"
          />
        )}

        {/* 4) blue cursor bar */}
        {hover && (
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
