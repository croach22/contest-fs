import React from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react/dist/iconify.js";

interface ClipSearchCardProps {
  title: string;
  thumbnail: string;
  duration: number;
  relevanceScore: number;
  onSelect: () => void;
}

const placeholderClip = "/default-thumbnail.jpg";

export default function ClipSearchCard({
  title,
  thumbnail,
  duration,
  relevanceScore,
  onSelect
}: Readonly<ClipSearchCardProps>) {
  return (
    <div className="bg-neutral-800 rounded-md overflow-hidden hover:bg-neutral-700/50 transition-colors border border-neutral-700">
      <div className="relative w-full h-32">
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
        <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
          {Math.floor(duration / 60)}:{(duration % 60).toString().padStart(2, '0')}
        </div>
        <div className="absolute top-2 right-2 bg-green-600/90 text-white text-xs px-2 py-1 rounded-full">
          {Math.round(relevanceScore * 100)}%
        </div>
      </div>
      <div className="p-3">
        <h3 className="text-white font-medium text-sm line-clamp-1">{title}</h3>
        <div className="flex justify-between items-center mt-2">
          <Button 
            variant="outline" 
            size="sm" 
            className="text-xs bg-neutral-700 hover:bg-neutral-600 border-neutral-600 text-white"
            onClick={onSelect}
          >
            <Icon icon="heroicons:plus-small" className="mr-1 h-4 w-4" />
            Add to Timeline
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            className="text-xs text-neutral-400 hover:text-white hover:bg-neutral-700"
          >
            <Icon icon="heroicons:play" className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
} 