"use client";
import React, { useMemo, useCallback, useState } from "react";
import type { Album } from "@/types/album";
import type { Asset } from "@/types/asset";
import { Icon } from "@iconify/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import FileUploader from "@/components/file-uploader/fileUploader";
import foldersService from "@/services/folders.service";
import { useAuthContext } from "@/context/auth.context";
import searchService, { type ClipResult } from "@/services/search.service";
import ClipSearchCard from "@/app/(authenticated)/projects/[projectId]/components/refinery/components/clip-search-card";
import { SearchIcon } from "lucide-react";
import { ASSET_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { AudioVisualToggle } from "@/app/(authenticated)/projects/[projectId]/components/refinery/components/audio-visual-toggle";
import type { SearchMode } from "@/types/search";

const PAGE_SIZE = 25;

const bestAssetUrl = (asset: Asset): string | null => {
  // Prefer MP4-like progressive over HLS if possible
  const prefs = ["p720", "p480", "p360", "full"] as const;
  for (const key of prefs) {
    const url = asset.variants?.[key]?.video_url;
    if (url) return url;
  }
  return null;
};

const bestVariantsUrl = (
  variants: Asset["variants"] | undefined,
): string | null => {
  if (!variants) return null;
  const prefs = ["p720", "p480", "p360", "full"] as const;
  for (const key of prefs) {
    const v = variants[key];
    const url = v?.video_url as string | undefined;
    if (url) return url;
  }
  // hls.master.video_url fallback if present
  return variants?.hls?.master?.video_url ?? null;
};

export default function MediaTab({ folder }: { folder: Album }) {
  const assets = useMemo(() => folder.photos ?? [], [folder]);
  const { organizationDetails } = useAuthContext();
  const [searchMode, setSearchMode] = useState<SearchMode>("visual");
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [searchResults, setSearchResults] = useState<ClipResult[]>([]);
  const [playingId, setPlayingId] = useState<string | number | null>(null);

  const assetsIds = useMemo(() => assets.map((a) => a.id), [assets]);

  // No custom drag preview/overlay for now

  const setDragPayload = useCallback(
    (
      e: React.DragEvent,
      {
        url,
        filename,
        databaseId,
      }: { url: string; filename: string; databaseId?: number },
    ) => {
      const payload = JSON.stringify({ url, filename, databaseId });
      e.dataTransfer.setData("application/x-remotion-remote-asset", payload);
      e.dataTransfer.setData("text/uri-list", url);
      e.dataTransfer.effectAllowed = "copy";
    },
    [],
  );

  // No overlay drag for now

  const onAssetDragStart = useCallback(
    (e: React.DragEvent, asset: Asset) => {
      const url = bestAssetUrl(asset);
      if (!url) return;
      const filename = asset.display_name || asset.filename || "asset";
      setDragPayload(e, {
        url,
        filename,
        databaseId: asset.id,
      });
    },
    [setDragPayload],
  );

  const onResultDragStart = useCallback(
    (e: React.DragEvent, result: ClipResult) => {
      const url = bestVariantsUrl(result.variants);
      if (!url) return;
      const filename = result.filename || "clip";
      setDragPayload(e, {
        url,
        filename,
        databaseId: result.fileId,
      });
    },
    [setDragPayload],
  );
  // No-op drag end

  const onUpload = useCallback(() => {
    setTimeout(() => {
      foldersService.getFolderById(folder.id).then((f) => {
        if (!f) return;
        // no setFolder here; MediaTab receives folder as prop. The parent will refresh on its own.
        // This is a no-op placeholder to mirror previous behavior.
      });
    }, 10000);
  }, [folder.id]);

  const handleSearchModeChange = (mode: SearchMode) => {
    setSearchMode(mode);
    if (searchTerm.length > 0) {
      handleSearch(mode);
    }
  };

  const handleSearch = async (mode: SearchMode) => {
    if (!organizationDetails?.id) return;
    if (searchTerm.length > 0) {
      setIsLoading(true);
      try {
        const response = await searchService.getClipSearchResults(
          searchTerm,
          mode,
          organizationDetails.id,
          PAGE_SIZE,
          assetsIds,
        );
        setSearchResults(response?.results ?? []);
        setShowSearchResults(true);
      } catch (err) {
        console.error("Error fetching search results:", err);
        setSearchResults([]);
        setShowSearchResults(false);
      } finally {
        setIsLoading(false);
      }
    } else {
      setShowSearchResults(false);
      setSearchResults([]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch(searchMode);
    }
  };

  return (
    <div className="p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3 w-full">
          <div className="relative w-full flex items-center">
            <div className="absolute left-4 z-10">
              <AudioVisualToggle
                value={searchMode}
                onChange={(value) => handleSearchModeChange(value)}
              />
            </div>
            <Input
              type="text"
              placeholder="Describe the moment you want to pull into your project"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full h-10 pl-16 pr-8 border border-neutral-400 bg-transparent rounded-full text-sm"
            />
            <Button
              onClick={() => handleSearch(searchMode)}
              className="absolute right-1 top-1/2 -translate-y-1/2 bg-white rounded-full p-0 size-8 text-neutral-900 hover:text-neutral-700 transition-colors disabled:opacity-50"
              aria-label="Search"
              disabled={!searchTerm || isLoading}
            >
              <SearchIcon className="size-4" />
            </Button>
          </div>
          <FileUploader
            folder={folder}
            onUpload={onUpload}
            dialogTrigger={
              <Button
                variant="outline"
                className="w-full flex items-center justify-center gap-2 rounded-full bg-neutral-900 hover:bg-neutral-800 transition-colors border-white text-neutral-200 px-6"
              >
                <Icon
                  icon="icon-park-outline:upload-two"
                  className="text-4xl"
                />
                <p className="text-sm font-bold">Add Media</p>
              </Button>
            }
          />
        </div>
      </div>

      <div className="overflow-y-auto flex-1 custom-scroll">
        {isLoading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin h-8 w-8 border-2 border-neutral-400 rounded-full border-t-transparent"></div>
          </div>
        ) : (
          <div className="flex gap-4 flex-wrap">
            {showSearchResults ? (
              <>
                {searchResults.length ? (
                  searchResults.map((result, index) => (
                    <div
                      key={`take-${index}-${result.fileId}`}
                      className="cursor-grab"
                      draggable
                      onDragStart={(e) => onResultDragStart(e, result)}
                    >
                      <ClipSearchCard
                        assetId={result.fileId}
                        title={result.filename}
                        startTime={result.start}
                        endTime={result.end}
                        overview={searchTerm}
                        searchMode={searchMode}
                        transcript={result.text}
                        className={
                          searchMode === "conversation"
                            ? "w-96 min-w-96"
                            : "w-44 min-w-44"
                        }
                        variants={result.variants}
                        isViewing={playingId === result.externalId}
                        setIsViewing={(isPlaying) =>
                          setPlayingId(isPlaying ? result.externalId : null)
                        }
                      />
                    </div>
                  ))
                ) : (
                  <div className="flex flex-col items-center justify-center w-full text-center text-neutral-400 py-8">
                    <p>No search results found</p>
                    <p className="text-sm mt-2">
                      Try changing the search provider or search term
                    </p>
                  </div>
                )}
              </>
            ) : (
              <>
                {assets.map((video, index) => {
                  const url = bestAssetUrl(video);
                  if (!url) return null;
                  const endSeconds =
                    (video.variants?.p1080?.duration_in_ms ?? 0) / 1000;
                  return (
                    <div
                      key={`video-${index}-${video.id}`}
                      className="cursor-grab"
                      draggable
                      onDragStart={(e) => onAssetDragStart(e, video)}
                      title={video.display_name || video.filename}
                    >
                      <ClipSearchCard
                        assetId={video.id}
                        title={video.display_name ?? video.filename}
                        startTime={0}
                        endTime={endSeconds}
                        overview={video.filename}
                        searchMode={searchMode}
                        className="w-44 min-w-44"
                        variants={video.variants}
                        isProcessing={
                          video.upload_status !== ASSET_UPLOAD_STATUS.COMPLETED
                        }
                        isViewing={playingId === video.id}
                        setIsViewing={(isPlaying) =>
                          setPlayingId(isPlaying ? video.id : null)
                        }
                      />
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
