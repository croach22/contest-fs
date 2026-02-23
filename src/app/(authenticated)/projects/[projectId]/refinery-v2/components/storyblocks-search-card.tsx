"use client";

import React, { useMemo } from "react";
import type { Asset } from "@/types/asset";
import type { StoryblocksSearchResultItem } from "@/types/stock-media";
import ClipSearchCard from "./clip-search-card";
import { Button } from "@/components/ui/button";

interface StoryblocksSearchCardProps {
  item: StoryblocksSearchResultItem;
  className?: string;
  isViewing: boolean;
  setIsViewing: (playing: boolean) => void;
  isAddingToProject?: boolean;
  addError?: string | null;
  wasAddedToProject?: boolean;
  onAddToProject?: () => void;
}

const hashStringToPositiveInt = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) + 1;
};

const getSyntheticFileType = (mediaType: StoryblocksSearchResultItem["mediaType"]) => {
  switch (mediaType) {
    case "image":
      return "image/jpeg";
    case "music":
    case "sfx":
      return "audio/mpeg";
    default:
      return "video/mp4";
  }
};

const toSyntheticVariants = (
  item: StoryblocksSearchResultItem,
): Asset["variants"] => {
  if (item.mediaType === "image") {
    return {
      image: {
        image_url: item.directUrl ?? undefined,
        thumbnail_url: item.thumbnailUrl ?? item.directUrl ?? undefined,
        width: item.width ?? undefined,
        height: item.height ?? undefined,
      },
    };
  }

  if (item.mediaType === "music" || item.mediaType === "sfx") {
    return {
      audio: {
        audio_url: item.directUrl ?? undefined,
        duration_in_ms:
          typeof item.durationSec === "number"
            ? Math.round(item.durationSec * 1000)
            : undefined,
      },
      image: item.thumbnailUrl
        ? {
            thumbnail_url: item.thumbnailUrl,
          }
        : undefined,
    };
  }

  return {
    p720: item.directUrl
      ? {
          video_url: item.directUrl,
          thumbnail_url: item.thumbnailUrl ?? "",
          s3_uri: "",
          duration_in_ms:
            typeof item.durationSec === "number"
              ? Math.round(item.durationSec * 1000)
              : undefined,
        }
      : undefined,
    image: item.thumbnailUrl
      ? {
          thumbnail_url: item.thumbnailUrl,
          image_url: item.thumbnailUrl,
          width: item.width ?? undefined,
          height: item.height ?? undefined,
        }
      : undefined,
  };
};

export default function StoryblocksSearchCard({
  item,
  className,
  isViewing,
  setIsViewing,
  isAddingToProject = false,
  addError,
  wasAddedToProject = false,
  onAddToProject,
}: Readonly<StoryblocksSearchCardProps>) {
  const syntheticId = useMemo(() => {
    const numeric = Number(item.id);
    return Number.isFinite(numeric) && numeric > 0
      ? numeric
      : hashStringToPositiveInt(`storyblocks:${item.id}`);
  }, [item.id]);

  const variants = useMemo(() => toSyntheticVariants(item), [item]);
  const fileType = useMemo(() => getSyntheticFileType(item.mediaType), [item.mediaType]);
  const durationSec = item.durationSec ?? 0;

  return (
    <div className="relative">
      <ClipSearchCard
        assetId={syntheticId}
        title={item.title}
        startTime={0}
        endTime={durationSec}
        overview={`Storyblocks ${item.mediaType}`}
        searchMode="visual"
        className={className ?? "w-44 min-w-44"}
        variants={variants}
        fileType={fileType}
        isViewing={isViewing}
        setIsViewing={setIsViewing}
        draggable={Boolean(item.directUrl)}
        dragDatabaseId={null}
      />
      <div className="absolute top-2 left-2 rounded bg-black/70 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white z-10">
        Storyblocks
      </div>
      {!item.directUrl && (
        <div className="absolute inset-0 z-20 flex items-center justify-center rounded-md bg-black/65 px-3 text-center text-xs text-white">
          Preview URL unavailable for this result
        </div>
      )}
      <div className="mt-2 space-y-1">
        <Button
          type="button"
          size="sm"
          disabled={isAddingToProject || !onAddToProject}
          onClick={(event) => {
            event.stopPropagation();
            onAddToProject?.();
          }}
          className="w-full h-8 rounded-md bg-neutral-700 hover:bg-neutral-600 text-white text-xs"
        >
          {wasAddedToProject
            ? "Added to project"
            : isAddingToProject
              ? "Adding..."
              : "Add to project"}
        </Button>
        {addError ? (
          <p className="text-[11px] text-red-300 px-1">{addError}</p>
        ) : null}
      </div>
    </div>
  );
}
