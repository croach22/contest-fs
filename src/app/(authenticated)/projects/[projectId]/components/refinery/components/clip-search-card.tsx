import React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react/dist/iconify.js";
import { Confidence } from "@/enums/confidence";
import ConfidenceTag from "@/components/confidence-tag";
import { formatTimeSecond } from "@/lib/utils";

interface ClipSearchCardProps {
  title: string;
  thumbnail: string;
  startTime: number;
  endTime: number;
  confidence: Confidence;
}

const placeholderClip = "/default-thumbnail.jpg";

export default function ClipSearchCard({
  title,
  thumbnail,
  startTime,
  endTime,
  confidence,
}: Readonly<ClipSearchCardProps>) {
  return (
    <div className="bg-neutral-800 rounded-md overflow-hidden hover:bg-neutral-700/50 transition-colors border border-neutral-700">
      <div className="relative w-full h-[280px]"> {/* Fixed height for smaller card */}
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
        <div className="absolute bottom-0 left-0 right-0 bg-black/50 p-2">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-white font-medium text-sm line-clamp-1">{title}</h3>
              <div className="text-white text-xs">
                {`${formatTimeSecond(startTime)} : ${formatTimeSecond(endTime)}`}
              </div>
            </div>
            <ConfidenceTag
              confidence={confidence}
            />
          </div>
        </div>
      </div>
    </div>
  );
} 