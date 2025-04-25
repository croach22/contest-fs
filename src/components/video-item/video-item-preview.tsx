"use client";
import React, { useRef } from "react";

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

export default function VideoItemPreview({
  asset,
  size,
}: Readonly<VideoItemProps>) {
  const [open, setOpen] = React.useState(false);
  const videoRef = useRef<ReactPlayer>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // close tooltip when clicking outside
  const handleClickOutside = (event: MouseEvent) => {
    if (
      containerRef.current &&
      !containerRef.current.contains(event.target as Node)
    ) {
      setOpen(false);
    }
  };
  React.useEffect(() => {
    document.addEventListener("click", handleClickOutside);
    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, [videoRef]);

  const onClick = () => {
    setOpen(!open);
  };

  return (
    <div ref={containerRef} className="relative">
      <NewVideoItem asset={asset} size={size} scrubbing>
        <TooltipProvider>
          <Tooltip open={open} delayDuration={0}>
            <TooltipTrigger className="absolute top-4 right-4">
              <Info className="text-neutral-100 size-4" onClick={onClick} />
            </TooltipTrigger>
            <TooltipContent className="bg-neutral-900 border-neutral-600 border aspect-[9/16] h-[600px] p-4 flex flex-col items-center justify-center rounded-md relative">
              {open && (
                <ReactPlayer
                  ref={videoRef}
                  url={asset?.variants?.hls?.p720.video_url}
                  loop={false}
                  controls={true}
                  width={"100%"}
                  height={"100%"}
                  className="h-full object-cover"
                />
              )}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </NewVideoItem>
    </div>
  );
}
