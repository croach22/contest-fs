import React from "react";
import Image from "next/image";
import { Confidence } from "@/enums/confidence";
import ConfidenceTag from "@/components/confidence-tag";
import { formatTimeSecond } from "@/lib/utils";
import { useDrag } from "react-dnd";
import { DRAG_TYPE_CLIP_SEARCH_CARD } from "../types/dnd-types";

interface ClipSearchCardProps {
  assetId: number;
  title: string;
  thumbnail: string;
  startTime: number;
  endTime: number;
  confidence: Confidence;
  overview: string;
  className?: string;
}

const placeholderClip = "/default-thumbnail.jpg";

export default function ClipSearchCard({
  assetId,
  title,
  thumbnail,
  startTime,
  endTime,
  confidence,
  overview,
  className,
}: Readonly<ClipSearchCardProps>) {
  const [{ isDragging }, dragRef] = useDrag({
    type: DRAG_TYPE_CLIP_SEARCH_CARD,
    item: {
      assetId: assetId,
      startTime: startTime,
      endTime: endTime,
      overview: overview,
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const opacity = isDragging ? 0.5 : 1;

  return (
    <div
      ref={dragRef as unknown as React.RefObject<HTMLDivElement>}
      className={`bg-neutral-800 rounded-md overflow-hidden hover:bg-neutral-700/50 transition-colors border border-neutral-700 ${className || ""}`}
      style={{ opacity }}
    >
      <div className="relative w-full aspect-[9/16]">
        <Image
          src={thumbnail}
          alt={title}
          className="object-cover"
          fill
          sizes="(max-width: 768px) 100vw, 300px"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = placeholderClip;
          }}
        />
        <div className="absolute bottom-0 left-0 right-0 bg-black/50 px-2 py-4">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h3 className="text-white font-medium text-xs line-clamp-1">
                {title.length > 12 ? `${title.slice(0, 10)}...` : title}
              </h3>
              <div className="text-white text-xs">
                {`${formatTimeSecond(startTime)} : ${formatTimeSecond(endTime)}`}
              </div>
            </div>
            <ConfidenceTag confidence={confidence} />
          </div>
        </div>
      </div>
    </div>
  );
}
