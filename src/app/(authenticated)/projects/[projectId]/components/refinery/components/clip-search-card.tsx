import React, { useState } from "react";
import Image from "next/image";
import { Confidence } from "@/enums/confidence";
import ConfidenceTag from "@/components/confidence-tag";
import { formatTimeSecond } from "@/lib/utils";
import { useDrag } from "react-dnd";
import { DRAG_TYPE_CLIP_SEARCH_CARD } from "../types/dnd-types";
import assetsService from "@/services/assets.service";
import { Asset } from "@/types/asset";
import { Button } from "@/components/ui/button";
import { XIcon } from "lucide-react";

interface ClipSearchCardProps {
  assetId: number;
  title: string;
  thumbnail: string;
  startTime: number;
  endTime: number;
  confidence: Confidence;
  overview: string;
  className?: string;
  onReplace?: () => void;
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
  onReplace,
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
    canDrag: () => !isLoading && !asset,
  });

  const [isLoading, setIsLoading] = React.useState(false);
  const [asset, setAsset] = useState<Asset | null>(null);

  const fetchAsset = (assetId: number) => {
    if (isLoading || asset) return;
    setIsLoading(true);
    assetsService.getAssetById(assetId).then((res) => {
      if (res) {
        setAsset(res);
      }
      setIsLoading(false);
    });
  };

  const opacity = isDragging ? 0.5 : 1;

  return (
    <div
      ref={dragRef as unknown as React.RefObject<HTMLDivElement>}
      className={`bg-neutral-800 rounded-md overflow-hidden hover:bg-neutral-700/50 transition-colors border border-neutral-700 ${className ?? ""}`}
      style={{ opacity }}
    >
      <div
        className="relative w-full aspect-[9/16]"
        onClick={() => fetchAsset(assetId)}
      >
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <div className="animate-spin h-8 w-8 border-2 border-neutral-400 rounded-full border-t-transparent"></div>
          </div>
        )}
        {!isLoading && asset && (
          <>
            <video
              src={asset?.variants?.full?.video_url}
              className="absolute inset-0 w-full h-full object-cover"
              controls
            />
            <Button
              variant="ghost"
              className="absolute top-2 left-2 z-10 text-black"
              onClick={(e) => {
                e.stopPropagation();
                setAsset(null);
              }}
            >
              <XIcon className="h-4 w-4" />
            </Button>
            {onReplace && (
              <Button
                className="absolute top-2 right-2 z-10 bg-white text-black hover:bg-white/80"
                onClick={(e) => {
                  e.stopPropagation();
                  onReplace();
                }}
              >
                Replace
              </Button>
            )}
          </>
        )}
        {!isLoading && !asset && (
          <>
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
          </>
        )}
      </div>
    </div>
  );
}
