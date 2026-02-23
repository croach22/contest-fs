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
import { ProjectScene } from "@/types/scene";
import FileUploader from "@/components/file-uploader/fileUploader";
import { Album } from "@/types/album";
import { Icon } from "@iconify/react";
import foldersService from "@/services/folders.service";
import searchService, {
  ClipResult,
  ClipSearchResponse,
} from "@/services/search.service";
import storyblocksService from "@/services/storyblocks.service";
import { useAuthContext } from "@/context/auth.context";
import { Input } from "@/components/ui/input";
import { SearchIcon, ChevronDown, Check, Eye, Speech } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ASSET_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { SearchMode } from "@/types/search";
import ClipSearchCard from "./clip-search-card";
import projectsService from "@/services/projects.service";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { getAssetDurationSeconds } from "@/lib/media-asset";
import type {
  StoryblocksMediaType,
  StoryblocksSearchResultItem,
} from "@/types/stock-media";
import StoryblocksSearchCard from "./storyblocks-search-card";

const PAGE_SIZE = 25;
const ALBUM_REFRESH_INTERVAL = 30_000;
const MEDIA_UPLOAD_DELAY = 10_000;

interface SearchScopeOption {
  id: "current" | "global" | number;
  label: string;
  type: "current" | "global" | "album";
}

type MediaSource = "library" | "storyblocks";
type FileUploaderHandle = {
  uploadFile: (file: File) => Promise<void>;
  handleGoogleDriveUpload: () => Promise<void>;
  handleDropBoxUpload: (files: unknown[]) => Promise<void>;
};

interface VideoLibraryProps {
  project: Project;
  folder: Album;
  setFolder: (folder: Album) => void;
  selectedClip: ProjectClip | null;
  onClipSelection: (clip: ProjectClip | null) => void;
  setPlaybackState: (state: boolean) => void;
  setScenes: (scenes: ProjectScene[]) => void;
  setIsProjectScenesRefreshing: (value: boolean) => void;
}

const MediaTab: FC<VideoLibraryProps> = ({
  project,
  folder,
  setFolder,
  setPlaybackState,
  setScenes,
  setIsProjectScenesRefreshing,
}) => {
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<ClipResult[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [mediaSource, setMediaSource] = useState<MediaSource>("library");
  const [storyblocksMediaType, setStoryblocksMediaType] =
    useState<StoryblocksMediaType>("video");
  const [storyblocksResults, setStoryblocksResults] = useState<
    StoryblocksSearchResultItem[]
  >([]);
  const [isStoryblocksLoading, setIsStoryblocksLoading] = useState(false);
  const [storyblocksError, setStoryblocksError] = useState<string | null>(null);
  const [hasStoryblocksSearch, setHasStoryblocksSearch] = useState(false);
  const [importingStoryblocksIds, setImportingStoryblocksIds] = useState<
    Record<string, boolean>
  >({});
  const [storyblocksImportErrors, setStoryblocksImportErrors] = useState<
    Record<string, string>
  >({});
  const [addedStoryblocksIds, setAddedStoryblocksIds] = useState<
    Record<string, boolean>
  >({});
  const { organizationDetails } = useAuthContext();
  const [playingIndex, setPlayingIndex] = useState<string | null | number>(
    null,
  );
  const [searchMode, setSearchMode] = useState<SearchMode>("visual");
  const [searchScope, setSearchScope] = useState<SearchScopeOption>({
    id: "current",
    label: "Current Project",
    type: "current",
  });
  const [albumFilter, setAlbumFilter] = useState("");
  const [isSearchScopeOpen, setIsSearchScopeOpen] = useState(false);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [isLoadingAlbums, setIsLoadingAlbums] = useState(false);
  const [selectedAlbumDetails, setSelectedAlbumDetails] =
    useState<Album | null>(null);

  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const storyblocksUploaderRef = useRef<FileUploaderHandle | null>(null);

  const filteredAlbums = useMemo(() => {
    return albums
      .filter((a) => a.name.toLowerCase().includes(albumFilter.toLowerCase()))
      .filter((a) => a.id !== folder.id)
      .sort((a, b) => b.id - a.id);
  }, [albumFilter, albums, folder.id]);

  const fetchAlbums = async () => {
    if (albums.length > 0) return; // Already fetched

    setIsLoadingAlbums(true);
    try {
      const fetchedAlbums = await foldersService.getAlbums(
        organizationDetails.id,
        true,
      );

      // Flatten other_albums from all albums
      const allAlbums: Album[] = [];
      fetchedAlbums.forEach((album) => {
        if (album.other_albums && album.other_albums.length > 0) {
          allAlbums.push(...album.other_albums);
        }
      });

      setAlbums(allAlbums);
    } catch (error) {
      console.error("Error fetching albums:", error);
    } finally {
      setIsLoadingAlbums(false);
    }
  };

  const handleSearchScopeOpenChange = (open: boolean) => {
    setIsSearchScopeOpen(open);
    if (open) {
      fetchAlbums();
    }
  };

  // Fetch album details when an album is selected
  useEffect(() => {
    const fetchSelectedAlbumDetails = async () => {
      if (searchScope.type === "album" && typeof searchScope.id === "number") {
        try {
          const albumDetails = await foldersService.getFolderById(
            searchScope.id,
          );
          setSelectedAlbumDetails(albumDetails ?? null);
        } catch (error) {
          console.error("Error fetching album details:", error);
          setSelectedAlbumDetails(null);
        }
      } else {
        setSelectedAlbumDetails(null);
      }
    };

    fetchSelectedAlbumDetails();
  }, [searchScope]);

  const filteredAssets = useMemo(() => {
    // If an album is selected in search scope, use its photos
    if (searchScope.type === "album" && selectedAlbumDetails) {
      return (selectedAlbumDetails.photos ?? []) as Asset[];
    }

    // Otherwise, use the current project/folder photos
    const filtered = [
      ...(project?.project_assets?.map((v) => v.photos) ?? []),
      ...(folder.photos ?? []),
    ].filter((v) => v);
    // remove duplicates
    const uniqueAssets = Array.from(
      new Set(filtered.map((video) => video?.id)),
    ).map((id) => filtered.find((video) => video?.id === id));
    return uniqueAssets.filter((video) => video !== undefined) as Asset[];
  }, [
    project?.project_assets,
    folder.photos,
    searchScope.type,
    selectedAlbumDetails,
  ]);

  const assetsIds = useMemo(() => {
    return filteredAssets.map((a) => a.id);
  }, [filteredAssets]);

  const existingFileNames = useMemo(() => {
    const names = new Set<string>();
    project.project_assets?.forEach((projectAsset) => {
      if (projectAsset.photos?.filename) {
        names.add(projectAsset.photos.filename);
      }
    });
    folder.photos?.forEach((photo) => {
      if (photo.filename) {
        names.add(photo.filename);
      }
    });
    return Array.from(names);
  }, [project.project_assets, folder.photos]);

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
              try {
                // Once all uploads are complete, regenerate the storyboard
                setIsProjectScenesRefreshing(true);
                const scenesResponse =
                  await projectsService.createProjectScenes(project.id);
                if (scenesResponse?.scenes) {
                  setScenes(scenesResponse.scenes);
                }
              } finally {
                setIsProjectScenesRefreshing(false);
              }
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
    [folder, setFolder, project.id, setScenes, setIsProjectScenesRefreshing],
  );

  const onUpload = () => {
    // Wait for the media to be uploaded to the DB
    refreshAlbum(MEDIA_UPLOAD_DELAY);
  };

  // Polling effect to check for assets that are still processing
  useEffect(() => {
    pollingIntervalRef.current = setInterval(() => {
      const pendingAssets = filteredAssets.filter((asset) =>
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
  }, [filteredAssets, refreshAlbum]);

  const handleSearchModeChange = (mode: SearchMode) => {
    setSearchMode(mode);
    if (mediaSource === "library" && searchTerm.length > 0) {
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
          searchScope.type === "current" ? assetsIds : undefined,
          searchScope.type === "album" ? (searchScope.id as number) : undefined,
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
      if (mediaSource === "storyblocks") {
        void handleStoryblocksSearch();
      } else {
        void handleSearch(searchMode);
      }
    }
  };

  const runStoryblocksSearch = async (mediaType: StoryblocksMediaType) => {
    if (!searchTerm.trim()) {
      setStoryblocksResults([]);
      setStoryblocksError(null);
      setHasStoryblocksSearch(false);
      return;
    }

    setIsStoryblocksLoading(true);
    setStoryblocksError(null);
    setHasStoryblocksSearch(true);
    try {
      const response = await storyblocksService.search({
        query: searchTerm.trim(),
        mediaType,
        projectId: project.id,
        page: 1,
        pageSize: PAGE_SIZE,
      });
      setStoryblocksResults(response.results ?? []);
    } catch (error) {
      console.error("Error fetching Storyblocks search results:", error);
      setStoryblocksResults([]);
      setStoryblocksError(
        error instanceof Error ? error.message : "Failed to search Storyblocks",
      );
    } finally {
      setIsStoryblocksLoading(false);
    }
  };

  const handleStoryblocksSearch = async () => {
    await runStoryblocksSearch(storyblocksMediaType);
  };

  const storyblocksItemKey = (item: StoryblocksSearchResultItem) =>
    `${item.mediaType}:${item.id}`;

  const handleAddStoryblocksToProject = async (
    item: StoryblocksSearchResultItem,
  ) => {
    const key = storyblocksItemKey(item);
    if (addedStoryblocksIds[key]) {
      return;
    }

    setImportingStoryblocksIds((prev) => ({ ...prev, [key]: true }));
    setStoryblocksImportErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });

    try {
      const file = await storyblocksService.downloadForImport({
        assetId: item.id,
        mediaType: item.mediaType,
        projectId: project.id,
        title: item.title,
      });

      if (!storyblocksUploaderRef.current) {
        throw new Error("Uploader is not ready");
      }

      await storyblocksUploaderRef.current.uploadFile(file);
      setAddedStoryblocksIds((prev) => ({ ...prev, [key]: true }));
    } catch (error) {
      console.error("Error adding Storyblocks asset to project:", error);
      setStoryblocksImportErrors((prev) => ({
        ...prev,
        [key]:
          error instanceof Error
            ? error.message
            : "Failed to add asset to project",
      }));
    } finally {
      setImportingStoryblocksIds((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const renderLibraryContent = () => {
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
            {filteredAssets.map(
              (video, index) =>
                video && (
                  <ClipSearchCard
                    key={`video-${index}-${video.id}`}
                    assetId={video.id}
                    title={video.display_name ?? video.filename}
                    startTime={0}
                    endTime={getAssetDurationSeconds(video)}
                    overview={video.filename}
                    searchMode={searchMode}
                    className="w-44"
                    variants={video.variants}
                    fileType={video.file_type}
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

  const renderStoryblocksContent = () => {
    if (storyblocksError) {
      return (
        <div className="flex flex-col items-center justify-center w-full text-center text-red-300 py-8">
          <p>{storyblocksError}</p>
          <p className="text-sm mt-2 text-neutral-400">
            Check Storyblocks API configuration and try again.
          </p>
        </div>
      );
    }

    if (!hasStoryblocksSearch) {
      return (
        <div className="flex flex-col items-center justify-center w-full text-center text-neutral-400 py-8">
          <p>Search Storyblocks to add stock media</p>
          <p className="text-sm mt-2">
            Drag any result directly to the timeline or canvas.
          </p>
        </div>
      );
    }

    if (storyblocksResults.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center w-full text-center text-neutral-400 py-8">
          <p>No Storyblocks results found</p>
          <p className="text-sm mt-2">
            Try a different query or media type.
          </p>
        </div>
      );
    }

    return (
      <div className="flex gap-4 flex-wrap">
        {storyblocksResults.map((item, index) => {
          const key = storyblocksItemKey(item);
          return (
            <StoryblocksSearchCard
              key={`storyblocks-${item.mediaType}-${item.id}-${index}`}
              item={item}
              className="w-44 min-w-44"
              isAddingToProject={Boolean(importingStoryblocksIds[key])}
              addError={storyblocksImportErrors[key] ?? null}
              wasAddedToProject={Boolean(addedStoryblocksIds[key])}
              onAddToProject={() => void handleAddStoryblocksToProject(item)}
              isViewing={playingIndex === `storyblocks-${item.id}`}
              setIsViewing={(isPlaying) => {
                if (isPlaying) {
                  setPlayingIndex(`storyblocks-${item.id}`);
                  setPlaybackState(false);
                } else {
                  setPlayingIndex(null);
                }
              }}
            />
          );
        })}
      </div>
    );
  };

  const renderFileUploadTrigger = (
    <Button
      className="flex items-center justify-center gap-1.5 rounded-md bg-blue-600 hover:bg-blue-700 transition-colors text-white px-3 h-10 whitespace-nowrap"
      onClick={() => {}}
    >
      <Icon icon="icon-park-outline:upload-two" className="text-lg" />
      <span className="text-xs font-medium">Upload Media</span>
    </Button>
  );

  const renderSearchScopeDropdown = () => (
    <Popover
      open={isSearchScopeOpen}
      onOpenChange={handleSearchScopeOpenChange}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="justify-between bg-neutral-900 border-neutral-700 hover:bg-neutral-800 text-white min-w-[180px] h-10"
        >
          <span className="text-sm">{searchScope.label}</span>
          <ChevronDown className="h-4 w-4 opacity-50 ml-2" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[280px] p-0 bg-neutral-900 border-neutral-700"
        align="start"
      >
        <div className="flex flex-col">
          {/* Current Project Option */}
          <button
            onClick={() => {
              setSearchScope({
                id: "current",
                label: "Current Project",
                type: "current",
              });
              setIsSearchScopeOpen(false);
            }}
            className="flex items-center justify-between px-4 py-2.5 hover:bg-neutral-800 text-white text-sm"
          >
            <span>Current Project</span>
            {searchScope.type === "current" && (
              <Check className="h-4 w-4 text-blue-500" />
            )}
          </button>

          {/* Global Archive Option */}
          <button
            onClick={() => {
              setSearchScope({
                id: "global",
                label: "All Projects",
                type: "global",
              });
              setIsSearchScopeOpen(false);
            }}
            className="flex items-center justify-between px-4 py-2.5 hover:bg-neutral-800 text-white text-sm"
          >
            <span>All Projects</span>
            {searchScope.type === "global" && (
              <Check className="h-4 w-4 text-blue-500" />
            )}
          </button>

          {/* Separator and Filter Input - Only show if there are albums */}
          {albums.length > 0 && (
            <>
              <div className="h-px bg-neutral-700 my-2" />
              <div className="px-3 pb-2">
                <Input
                  type="text"
                  placeholder="Filter projects..."
                  value={albumFilter}
                  onChange={(e) => setAlbumFilter(e.target.value)}
                  className="h-8 bg-neutral-800 border-neutral-700 text-white text-sm"
                />
              </div>
            </>
          )}

          {/* Album List */}
          <div className="max-h-48 overflow-y-auto custom-scroll">
            {isLoadingAlbums ? (
              <div className="flex justify-center items-center py-8">
                <div className="animate-spin h-6 w-6 border-2 border-neutral-400 rounded-full border-t-transparent"></div>
              </div>
            ) : filteredAlbums.length > 0 ? (
              filteredAlbums.map((album) => (
                <button
                  key={album.id}
                  onClick={() => {
                    setSearchScope({
                      id: album.id,
                      label: album.name,
                      type: "album",
                    });
                    setIsSearchScopeOpen(false);
                  }}
                  className="flex items-center justify-between w-full px-4 py-2 hover:bg-neutral-800 text-white text-sm text-left"
                >
                  <span>{album.name}</span>
                  {searchScope.id === album.id && (
                    <Check className="h-4 w-4 text-blue-500" />
                  )}
                </button>
              ))
            ) : (
              <div className="px-4 py-2 text-sm text-neutral-500">
                {albums.length === 0 && !isLoadingAlbums
                  ? "No albums found"
                  : "No projects found"}
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );

  const renderMediaSourceToggle = () => (
    <div className="flex bg-neutral-800 rounded-md p-0.5 border border-neutral-700 h-10">
      <Button
        onClick={() => setMediaSource("library")}
        className={`px-4 h-full rounded transition-colors text-xs font-medium ${
          mediaSource === "library"
            ? "bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
            : "bg-transparent hover:bg-neutral-700 text-neutral-300"
        }`}
      >
        My Media
      </Button>
      <Button
        onClick={() => setMediaSource("storyblocks")}
        className={`px-4 h-full rounded transition-colors text-xs font-medium ${
          mediaSource === "storyblocks"
            ? "bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
            : "bg-transparent hover:bg-neutral-700 text-neutral-300"
        }`}
      >
        Storyblocks
      </Button>
    </div>
  );

  const renderStoryblocksTypeToggle = () => (
    <div className="flex bg-neutral-800 rounded-md p-0.5 border border-neutral-700 h-10">
      {(
        [
          ["video", "Video"],
          ["image", "Images"],
          ["music", "Music"],
          ["sfx", "SFX"],
        ] as const
      ).map(([type, label]) => (
        <Button
          key={type}
          onClick={() => {
            setStoryblocksMediaType(type);
            if (mediaSource === "storyblocks" && searchTerm.trim()) {
              void runStoryblocksSearch(type);
            }
          }}
          className={`px-3 h-full rounded transition-colors text-xs font-medium ${
            storyblocksMediaType === type
              ? "bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
              : "bg-transparent hover:bg-neutral-700 text-neutral-300"
          }`}
        >
          {label}
        </Button>
      ))}
    </div>
  );

  return (
    <div className="p-4 h-full flex flex-col">
      {/* Controls Row: Search In, Dropdown, Toggle, and Upload Button */}
      <div className="flex items-center gap-3 mb-3">
        {renderMediaSourceToggle()}

        {mediaSource === "library" ? (
          <>
            <label className="text-xs text-neutral-400 whitespace-nowrap">
              Search In
            </label>
            {renderSearchScopeDropdown()}

            {/* Visual/Dialogue Toggle - Segmented Control Style */}
            <div className="flex bg-neutral-800 rounded-md p-0.5 border border-neutral-700 h-10">
              <Button
                onClick={() => handleSearchModeChange("visual")}
                className={`flex items-center justify-center gap-1 px-4 h-full rounded transition-colors text-xs font-medium ${
                  searchMode === "visual"
                    ? "bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                    : "bg-transparent hover:bg-neutral-700 text-neutral-300"
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Visual</span>
              </Button>
              <Button
                onClick={() => handleSearchModeChange("conversation")}
                className={`flex items-center justify-center gap-1 px-4 h-full rounded transition-colors text-xs font-medium ${
                  searchMode === "conversation"
                    ? "bg-blue-600 hover:bg-blue-700 text-white shadow-sm"
                    : "bg-transparent hover:bg-neutral-700 text-neutral-300"
                }`}
              >
                <Speech className="h-3.5 w-3.5" />
                <span>Dialogue</span>
              </Button>
            </div>

            <div className="ml-auto">
              <FileUploader
                ref={storyblocksUploaderRef}
                folder={folder}
                onUpload={onUpload}
                dialogTrigger={renderFileUploadTrigger}
                projectId={project.id}
                skipDuplicates={true}
                existingFileNames={existingFileNames}
              />
            </div>
          </>
        ) : (
          <>
            <label className="text-xs text-neutral-400 whitespace-nowrap">
              Type
            </label>
            {renderStoryblocksTypeToggle()}
          </>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative mb-3">
        <Input
          type="text"
          placeholder={
            mediaSource === "storyblocks"
              ? "search Storyblocks stock media"
              : "describe the moment you are looking for"
          }
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-full h-10 pl-4 pr-12 border border-neutral-700 text-white bg-neutral-900 rounded-md text-sm placeholder:text-neutral-500"
        />
        <Button
          onClick={() => {
            if (mediaSource === "storyblocks") {
              void handleStoryblocksSearch();
              return;
            }
            void handleSearch(searchMode);
          }}
          className="absolute right-2 top-1/2 -translate-y-1/2 bg-transparent hover:bg-neutral-800 p-1.5 h-auto text-neutral-400 hover:text-white transition-colors disabled:opacity-50"
          aria-label="Search"
          disabled={
            !searchTerm ||
            (mediaSource === "storyblocks" ? isStoryblocksLoading : isLoading)
          }
        >
          <SearchIcon className="h-4 w-4" />
        </Button>
      </div>

      {/* Content area */}
      <div className="overflow-y-auto flex-1 custom-scroll">
        {(mediaSource === "storyblocks" ? isStoryblocksLoading : isLoading) ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin h-8 w-8 border-2 border-neutral-400 rounded-full border-t-transparent"></div>
          </div>
        ) : (
          <>{mediaSource === "storyblocks" ? renderStoryblocksContent() : renderLibraryContent()}</>
        )}
      </div>
    </div>
  );
};

export default MediaTab;
