"use client";
import React, { useRef, useState, useEffect } from "react";
import { Asset } from "@/types/asset";
import NewVideoItem, { Size } from "./video-item";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import { Info } from "lucide-react";
import ReactPlayer from "react-player";

interface VideoItemProps {
  asset: Asset;
  size: Size;
}

export default function VideoItemPreview({ asset, size }: Readonly<VideoItemProps>) {
  const [open, setOpen] = useState(false);
  const videoRef        = useRef<ReactPlayer>(null);
  const containerRef    = useRef<HTMLDivElement>(null);

  /* close on outside-click */
  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("click", handle);
    return () => document.removeEventListener("click", handle);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <NewVideoItem asset={asset} size={size} useScrub>
        <TooltipProvider>
          <Tooltip open={open} delayDuration={0}>
            <TooltipTrigger className="absolute top-4 right-4">
              <Info
                className="text-neutral-100 size-4"
                onClick={() => setOpen(!open)}
              />
            </TooltipTrigger>

            <TooltipContent className="bg-neutral-900 border-neutral-600 border aspect-[9/16] h-[600px] p-4 flex flex-col items-center justify-center rounded-md relative">
              {open && (
                <ReactPlayer
                  ref={videoRef}
                  url={asset?.variants?.hls?.p720.video_url}
                  controls
                  width="100%"
                  height="100%"
                  className="object-cover h-full"
                />
              )}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </NewVideoItem>
    </div>
  );
}
