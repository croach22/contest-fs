import React, { FC, useMemo, useState } from "react";
import { useDrag } from "react-dnd";
import { Asset } from "@/types/asset";
import { DRAG_TYPE_LIBRARY_ITEM } from "../types/dnd-types";
import { Project, ProjectClip } from "@/types/project";
import NewVideoItem from "@/components/video-item/video-item";
import FileUploader from "@/components/file-uploader/fileUploader";
import { PlaybackState, PlaybackSource } from "@/enums/playback";
import { Album } from "@/types/album";
import { Icon } from "@iconify/react";
import foldersService from "@/services/folders.service";
import SearchProviderDropdown, {
  SearchProvider,
} from "./search-provider-dropdown";
import searchService, {
  ClipResult,
  ClipSearchResponse,
  MixpeekClipSearchResponse,
} from "@/services/search.service";
import { useAuthContext } from "@/context/auth.context";
import ClipSearchCard from "./clip-search-card";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

interface VideoLibraryProps {
  project: Project;
  folder: Album;
  setFolder: (folder: Album) => void;
  selectedClip: ProjectClip | null;
  onClipSelection: (clip: ProjectClip | null) => void;
  setPlaybackState: (state: PlaybackState) => void;
}

const VideoLibrary: FC<VideoLibraryProps> = ({
  project,
  folder,
  setFolder,
  selectedClip,
  onClipSelection,
  setPlaybackState,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchProvider, setSearchProvider] =
    useState<SearchProvider>("twelvelabs");
  const [searchResults, setSearchResults] = useState<ClipResult[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const { organizationDetails } = useAuthContext();

  const filteredVideos = useMemo(() => {
    const filtered = [
      ...(project?.project_assets?.map((v) => v.photos) ?? []),
      ...(folder.photos ?? []),
    ].filter((v) => v);
    // remove duplicates
    const uniqueVideos = Array.from(
      new Set(filtered.map((video) => video?.id)),
    ).map((id) => filtered.find((video) => video?.id === id));
    return uniqueVideos.filter((video) => video !== undefined) as Asset[];
  }, [project?.project_assets, folder.photos]);

  const onUpload = () => {
    setTimeout(() => {
      foldersService.getFolderById(folder.id).then((folder) => {
        if (!folder) return;
        setFolder(folder);
      });
    }, 10000); // 10 second timeout to let the file reach the DB
  };

  const handleSearch = async (provider: SearchProvider) => {
    if (searchTerm.length > 0) {
      setIsLoading(true);
      if (provider === "twelvelabs") {
        await searchService
          .getClipSearchResults(
            searchTerm,
            "visual",
            organizationDetails.id,
            PAGE_SIZE,
          )
          .then((response: ClipSearchResponse | undefined) => {
            setSearchResults(response?.results ?? []);
            setIsLoading(false);
            setShowSearchResults(true);
          })
          .catch((error) => {
            console.error("Error fetching search results takes:", error);
            setSearchResults([]);
            setIsLoading(false);
          });
      } else {
        await searchService
          .getMixpeekClipSearchResults(
            searchTerm,
            "visual",
            organizationDetails.id,
            PAGE_SIZE,
          )
          .then((response: MixpeekClipSearchResponse | undefined) => {
            setSearchResults(response?.results ?? []);
            setIsLoading(false);
            setShowSearchResults(true);
          })
          .catch((error) => {
            console.error("Error fetching search results:", error);
            setSearchResults([]);
            setIsLoading(false);
          });
      }
    } else {
      setShowSearchResults(false);
      setSearchResults([]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch(searchProvider);
    }
  };

  const handleClearSearch = () => {
    setSearchTerm("");
    setShowSearchResults(false);
    setSearchResults([]);
  };

  const handleSearchProviderChange = (provider: SearchProvider) => {
    setSearchProvider(provider);
    handleSearch(provider);
  };

  const renderContent = () => {
    return (
      <div className="flex gap-4 flex-wrap">
        {showSearchResults ? (
          <>
            {searchResults.length ? (
              searchResults.map((result, index) => (
                <ClipSearchCard
                  key={`take-${index}-${result.fileId}`}
                  assetId={result.fileId}
                  title={result.filename}
                  thumbnail={result.thumbnailUrl}
                  startTime={result.start}
                  endTime={result.end}
                  confidence={result.confidence}
                  overview={searchTerm}
                  className="w-44"
                />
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
            {filteredVideos.map(
              (video, index) =>
                video && (
                  <LibraryItem
                    key={index}
                    video={video}
                    selectedClip={selectedClip}
                    onClipSelection={onClipSelection}
                    setPlaybackState={setPlaybackState}
                  />
                ),
            )}
            <FileUploader
              folder={folder}
              onUpload={onUpload}
              dialogTrigger={renderFileUploadTrigger}
            />
          </>
        )}
      </div>
    );
  };

  const renderFileUploadTrigger = (
    <div className="w-44 h-[174px] cursor-pointer border-2 flex flex-col items-center justify-center gap-2 border-dashed border-neutral-300 rounded p-4 hover:bg-neutral-700 bg-neutral-800 text-neutral-200 hover:text-neutral-100 transition-all">
      <Icon icon="icon-park-outline:upload-two" className="text-4xl" />
      <p className="text-lg">Add Media</p>
    </div>
  );

  return (
    <div className="p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Your Media</h3>
        <div className="flex items-center gap-3">
          {showSearchResults && (
            <SearchProviderDropdown
              searchProvider={searchProvider}
              onSearchProviderChange={handleSearchProviderChange}
            />
          )}
          <div className="relative w-64">
            <input
              type="text"
              placeholder="What are you looking for?"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full p-2 pl-3 pr-8 border border-neutral-300 bg-transparent rounded-full text-sm"
            />
            {searchTerm && !isLoading && (
              <button
                onClick={handleClearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-200 transition-colors"
                aria-label="Clear search"
              >
                <Icon icon="mdi:close" className="text-sm" />
              </button>
            )}
          </div>
        </div>
      </div>
      {/* Content area */}
      <div className="overflow-y-auto flex-1 segments-scrollbar">
        {isLoading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin h-8 w-8 border-2 border-neutral-400 rounded-full border-t-transparent"></div>
          </div>
        ) : (
          <>{renderContent()}</>
        )}
      </div>
    </div>
  );
};

export default VideoLibrary;

/**
 * a`
 * "My Library" item - the entire asset is used when dropped on the timeline
 */
const LibraryItem: FC<{
  video: Asset;
  selectedClip: ProjectClip | null;
  onClipSelection: (clip: ProjectClip | null) => void;
  setPlaybackState: (playing: PlaybackState) => void;
}> = ({ video, selectedClip, onClipSelection, setPlaybackState }) => {
  const durationMs = video?.variants?.p1080?.duration_in_ms ?? 0;
  const durationSec = durationMs / 1000;

  // Create a DRAG SOURCE
  const [{ isDragging }, dragRef] = useDrag({
    type: DRAG_TYPE_LIBRARY_ITEM,
    item: {
      assetId: video.id,
      // entire clip
      startSec: 0,
      endSec: durationSec,
      durationSec,
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const opacity = isDragging ? 0.5 : 1;

  const handleClick = () => {
    const selectedClip: ProjectClip = {
      id: video.id,
      asset_id: video.id,
      start_time: 0,
      end_time: durationSec,
      position: 0,
    };
    setPlaybackState({
      source: PlaybackSource.PREVIEW,
      isPlaying: true,
    });
    onClipSelection(selectedClip);
  };

  return (
    <div
      ref={dragRef as unknown as React.RefObject<HTMLDivElement>}
      className={cn(
        "cursor-pointer",
        selectedClip && selectedClip.asset_id === video.id
          ? "outline outline-4 outline-yellow-500 rounded-lg m-1"
          : "",
      )}
      style={{ opacity }}
      onClick={handleClick}
    >
      <NewVideoItem asset={video} size="small" />
    </div>
  );
};
