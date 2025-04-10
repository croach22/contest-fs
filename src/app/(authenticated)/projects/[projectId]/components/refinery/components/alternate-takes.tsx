"use client";

import { useState, useEffect, useMemo } from "react";
import type { Project, ProjectClip } from "@/types/project";
import searchService, {
  ClipSearchResponse,
  MixpeekClipSearchResponse,
} from "@/services/search.service";
import { useAuthContext } from "@/context/auth.context";
import ClipSearchCard from "./clip-search-card";
import { Confidence } from "@/enums/confidence";
import SearchProviderDropdown, {
  SearchProvider,
} from "./search-provider-dropdown";
import { PlaybackState } from "@/enums/playback";

interface AlternateTake {
  id: string;
  assetId: number;
  title: string;
  thumbnail: string;
  startTime: number;
  endTime: number;
  confidence: Confidence;
}

interface AlternateTakesProps {
  project: Project;
  chapter: ProjectClip | null;
  onAddToTimeline?: (take: ProjectClip) => void;
  currentPlaybackState?: PlaybackState;
}

const PAGE_SIZE = 25;

export default function AlternateTakes({
  project,
  chapter,
  onAddToTimeline,
}: Readonly<AlternateTakesProps>) {
  const [alternateTakes, setAlternateTakes] = useState<AlternateTake[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchProvider, setSearchProvider] =
    useState<SearchProvider>("twelvelabs");
  const { organizationDetails } = useAuthContext();

  useEffect(() => {
    const fetchAlternateTakes = async () => {
      if (chapter && organizationDetails?.id) {
        setIsLoading(true);

        const query = chapter.overview;
        if (!query) {
          setAlternateTakes([]);
          setIsLoading(false);
          return;
        }

        if (searchProvider === "twelvelabs") {
          try {
            await searchService
              .getClipSearchResults(
                query,
                "visual",
                organizationDetails.id,
                PAGE_SIZE,
              )
              .then((response: ClipSearchResponse | undefined) => {
                // TODO: This is a temporary fix to filter out results that are not from the current project
                // It should be handled in the backend
                const projectAssetsIds =
                  project.project_assets?.map((asset) => asset.asset_id) ?? [];
                const filteredResults = response?.results.filter((item) =>
                  projectAssetsIds.includes(item.fileId),
                );
                const takes: AlternateTake[] =
                  filteredResults?.map((item, index) => ({
                    id: `take-${index}-${item.fileId}`,
                    assetId: item.fileId,
                    title: item.filename,
                    thumbnail: item.thumbnailUrl,
                    startTime: item.start,
                    endTime: item.end,
                    confidence: item.confidence,
                  })) ?? [];

                setAlternateTakes(takes);
                setIsLoading(false);
              })
              .catch((error) => {
                // Handle failure
                console.error("Error fetching alternate takes:", error);
                setAlternateTakes([]);
                setIsLoading(false);
              });
          } catch (error) {
            console.error("Error in search request:", error);
            setAlternateTakes([]);
            setIsLoading(false);
          }
        } else {
          // Use Mixpeek search
          try {
            await searchService
              .getMixpeekClipSearchResults(
                query,
                "visual",
                organizationDetails.id,
                PAGE_SIZE,
              )
              .then((response: MixpeekClipSearchResponse | undefined) => {
                // TODO: This is a temporary fix to filter out results that are not from the current project
                // It should be handled in the backend
                const projectAssetsIds =
                  project.project_assets?.map((asset) => asset.asset_id) ?? [];
                const filteredResults = response?.results.filter((item) =>
                  projectAssetsIds.includes(item.fileId),
                );
                // Transform the search results into AlternateTake format
                const takes: AlternateTake[] =
                  filteredResults?.map((item, index) => ({
                    id: `take-${index}-${item.fileId}`,
                    assetId: item.fileId,
                    title: item.filename,
                    thumbnail: item.thumbnailUrl,
                    startTime: item.start,
                    endTime: item.end,
                    confidence: item.confidence,
                  })) ?? [];

                setAlternateTakes(takes);
                setIsLoading(false);
              })
              .catch((error) => {
                // Handle failure
                console.error("Error fetching alternate takes:", error);
                setAlternateTakes([]);
                setIsLoading(false);
              });
          } catch (error) {
            console.error("Error in Mixpeek search request:", error);
            setAlternateTakes([]);
            setIsLoading(false);
          }
        }
      }
    };

    fetchAlternateTakes();
  }, [chapter, organizationDetails, searchProvider, project.project_assets]);

  const chapterNumber = useMemo(() => {
    return (
      project.project_clips.findIndex((clip) => clip.id === chapter?.id) + 1
    );
  }, [project.project_clips, chapter?.id]);

  // If no chapter is selected or chapter isn't found in the project clips which can happen on chapter delete
  if (!chapter || chapterNumber < 1) {
    return (
      <div className="flex items-center justify-center h-full bg-black text-neutral-400">
        <p>No chapter selected</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden bg-black">
      <div className="p-4 border-b border-neutral-700">
        <div className="flex items-center justify-between gap-2 mb-1">
          <h2 className="text-lg font-medium text-white">
            Chapter {chapterNumber}
          </h2>

          {/* Search Provider Dropdown */}
          <SearchProviderDropdown
            searchProvider={searchProvider}
            onSearchProviderChange={setSearchProvider}
          />
        </div>
        <p className="text-sm text-neutral-400">
          <span className="text-white">
            {chapter.overview ?? `Chapter ${chapter.asset_id}`}
          </span>
        </p>
      </div>

      {/* Alternate Takes Grid */}
      <div className="p-4 flex-grow overflow-y-auto">
        {isLoading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin h-8 w-8 border-2 border-neutral-400 rounded-full border-t-transparent"></div>
          </div>
        ) : alternateTakes.length > 0 ? (
          <div
            className="grid gap-4"
            style={{
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            }}
          >
            {alternateTakes.map((take) => (
              <ClipSearchCard
                key={take.id}
                assetId={take.assetId}
                title={take.title}
                thumbnail={take.thumbnail}
                startTime={take.startTime}
                endTime={take.endTime}
                confidence={take.confidence}
                overview={chapter.overview ?? ""}
                onReplace={() => {
                  if (onAddToTimeline) {
                    onAddToTimeline({
                      id: chapter.id,
                      asset_id: take.assetId,
                      start_time: take.startTime,
                      end_time: take.endTime,
                      position: chapter.position,
                    });
                  }
                }}
              />
            ))}
          </div>
        ) : (
          <div className="text-center text-neutral-400 py-8">
            <p>No alternate takes found</p>
            <p className="text-sm mt-2">
              Try changing the search provider or selecting a different chapter
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
