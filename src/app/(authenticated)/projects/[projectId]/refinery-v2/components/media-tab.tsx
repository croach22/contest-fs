import React, {
  FC,
  useMemo,
  useState,
  useRef,
  useEffect,
  useCallback,
} from "react";
import { Asset } from "@/types/asset";
import { Project, ProjectClip } from "@/types/project";
import FileUploader from "@/components/file-uploader/fileUploader";
import { Album } from "@/types/album";
import { Icon } from "@iconify/react";
import foldersService from "@/services/folders.service";
import searchService, {
  ClipResult,
  ClipSearchResponse,
} from "@/services/search.service";
import { useAuthContext } from "@/context/auth.context";
import { Input } from "@/components/ui/input";
import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ASSET_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { SearchMode } from "@/types/search";
import { AudioVisualToggle } from "./audio-visual-toggle";
import ClipSearchCard from "./clip-search-card";
import projectsService from "@/services/projects.service";

const PAGE_SIZE = 25;
const ALBUM_REFRESH_INTERVAL = 30_000;
const MEDIA_UPLOAD_DELAY = 10_000;

interface VideoLibraryProps {
  project: Project;
  folder: Album;
  setFolder: (folder: Album) => void;
  selectedClip: ProjectClip | null;
  onClipSelection: (clip: ProjectClip | null) => void;
  setPlaybackState: (state: boolean) => void;
}

const MediaTab: FC<VideoLibraryProps> = ({
  project,
  folder,
  setFolder,
  setPlaybackState,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<ClipResult[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const { organizationDetails } = useAuthContext();
  const [playingIndex, setPlayingIndex] = useState<string | null | number>(
    null,
  );
  const [searchMode, setSearchMode] = useState<SearchMode>("visual");

  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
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

  const assetsIds = useMemo(() => {
    return filteredVideos.map((a) => a.id);
  }, [filteredVideos]);

  const checkIfUploadsComplete = (folder: Album) => {
    return folder.photos?.every(
      (photo) => photo.upload_status === ASSET_UPLOAD_STATUS.COMPLETED,
    );
  };

  const refreshAlbum = useCallback(
    async (timeout: number = ALBUM_REFRESH_INTERVAL) => {
      if (refreshTimeoutRef.current) clearTimeout(refreshTimeoutRef.current);
      if (!folder) return;

      refreshTimeoutRef.current = setTimeout(async () => {
        try {
          const updatedFolder = await foldersService.getFolderById(folder.id);
          if (updatedFolder) {
            setFolder(updatedFolder);
            if (checkIfUploadsComplete(updatedFolder)) {
              // Once all uploads are complete, regenerate the storyboard
              projectsService.createProjectScenes(project.id);
            }
          }
        } catch (error) {
          console.warn(`Failed to refresh album id=${folder.id}:`, error);
        } finally {
          if (refreshTimeoutRef.current)
            clearTimeout(refreshTimeoutRef.current);
        }
      }, timeout);
    },
    [folder, setFolder, project.id],
  );

  const onUpload = () => {
    // Wait for the media to be uploaded to the DB
    refreshAlbum(MEDIA_UPLOAD_DELAY);
  };

  // Polling effect to check for assets that are still processing
  useEffect(() => {
    pollingIntervalRef.current = setInterval(() => {
      const pendingAssets = filteredVideos.filter((asset) =>
        [
          "FILE_SAVED",
          "META_DATA_SAVED",
          "TRANSCODINGS_SAVED",
          "GEMINI_FILE_ACTIVE",
        ].includes(asset.upload_status),
      );

      if (pendingAssets.length > 0) {
        refreshAlbum(0);
      } else {
        if (pollingIntervalRef.current) {
          clearInterval(pollingIntervalRef.current);
        }
      }
    }, ALBUM_REFRESH_INTERVAL);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [filteredVideos, refreshAlbum]);

  const handleSearchModeChange = (mode: SearchMode) => {
    setSearchMode(mode);
    if (searchTerm.length > 0) {
      handleSearch(mode);
    }
  };

  const handleSearch = async (mode: SearchMode) => {
    if (searchTerm.length > 0) {
      setIsLoading(true);
      await searchService
        .getClipSearchResults(
          searchTerm,
          mode,
          organizationDetails.id,
          PAGE_SIZE,
          assetsIds,
        )
        .then((response: ClipSearchResponse | undefined) => {
          setSearchResults(response?.results ?? []);
          setIsLoading(false);
          setShowSearchResults(true);
        })
        .catch((error) => {
          console.error("Error fetching search results:", error);
          setSearchResults([]);
          setIsLoading(false);
        });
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
                  isViewing={playingIndex === result.externalId}
                  setIsViewing={(isPlaying) => {
                    if (isPlaying) {
                      setPlayingIndex(result.externalId);
                      setPlaybackState(false);
                    } else {
                      setPlayingIndex(null);
                    }
                  }}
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
                  <ClipSearchCard
                    key={`video-${index}-${video.id}`}
                    assetId={video.id}
                    title={video.display_name ?? video.filename}
                    startTime={0}
                    endTime={
                      (video.variants?.p1080?.duration_in_ms ?? 0) / 1000
                    }
                    overview={video.filename}
                    searchMode={searchMode}
                    className="w-44"
                    variants={video.variants}
                    isProcessing={
                      video.upload_status != ASSET_UPLOAD_STATUS.COMPLETED
                    }
                    isViewing={playingIndex === video.id}
                    setIsViewing={(isPlaying) => {
                      if (isPlaying) {
                        setPlayingIndex(video.id);
                        setPlaybackState(false);
                      } else {
                        setPlayingIndex(null);
                      }
                    }}
                  />
                ),
            )}
          </>
        )}
      </div>
    );
  };

  const renderFileUploadTrigger = (
    <Button
      variant="outline"
      className="w-full flex items-center justify-center gap-2 rounded-full bg-neutral-900 hover:bg-neutral-800 transition-colors text-neutral-200 border-white px-6"
      onClick={() => {}}
    >
      <Icon icon="icon-park-outline:upload-two" className="text-4xl" />
      <p className="text-sm font-bold">Add Media</p>
    </Button>
  );

  return (
    <div className="p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-3 w-full">
          <div className="relative w-full flex items-center">
            <div className="absolute left-4 z-10">
              <AudioVisualToggle
                value={searchMode}
                onChange={(value) => {
                  handleSearchModeChange(value);
                }}
              />
            </div>
            <Input
              type="text"
              placeholder="Describe the moment you want to pull into your project"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full h-10 pl-16 pr-8 border border-neutral-400 text-white bg-transparent rounded-full text-sm"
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
            dialogTrigger={renderFileUploadTrigger}
            projectId={project.id}
          />
        </div>
      </div>
      {/* Content area */}
      <div className="overflow-y-auto flex-1 custom-scroll">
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

export default MediaTab;
