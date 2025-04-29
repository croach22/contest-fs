"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import type { Project, ProjectClip } from "@/types/project";
import searchService, {
  ClipResult,
  MixpeekClipSearchResponse,
} from "@/services/search.service";
import { useAuthContext } from "@/context/auth.context";
import ClipSearchCard from "./clip-search-card";
import { Confidence } from "@/enums/confidence";
import { Pencil } from "lucide-react";

import { Asset } from "@/types/asset";

interface AlternateTake {
  id: string;
  assetId: number;
  title: string;
  thumbnail: string;
  startTime: number;
  endTime: number;
  confidence: Confidence;
  variants: Asset["variants"];
}

interface AlternateTakesProps {
  project: Project;
  chapter: ProjectClip | null;
  setClips: (newClips: ProjectClip[]) => void;
  setChapter: (chapter: ProjectClip) => void;
  assets: Asset[];
  setPlaybackState: (state: boolean) => void;
}

const PAGE_SIZE = 25;

const transformResultsToTakes = (
  results: ClipResult[],
  chapter: ProjectClip,
): AlternateTake[] => {
  // Filter out current chapter from results
  return results
    .filter(
      (item) =>
        item.fileId !== chapter.asset_id ||
        item.start !== chapter.start_time ||
        item.end !== chapter.end_time,
    )
    .map((item, index) => ({
      id: `take-${index}-${item.fileId}`,
      assetId: item.fileId,
      title: item.filename,
      thumbnail: item.thumbnailUrl,
      startTime: item.start,
      endTime: item.end,
      confidence: item.confidence,
      variants: item.variants,
    }));
};

export default function AlternateTakes({
  project,
  chapter,
  setClips,
  setPlaybackState,
  setChapter,
  assets,
}: Readonly<AlternateTakesProps>) {
  const [alternateTakes, setAlternateTakes] = useState<AlternateTake[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isEditingChapterOverview, setIsEditingChapterOverview] =
    useState(false);
  const [newOverview, setNewOverview] = useState("");
  const { organizationDetails } = useAuthContext();
  const [playingIndex, setPlayingIndex] = useState<string | null>(null);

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
        try {
          await searchService
            .getMixpeekClipSearchResults(
              query,
              "visual",
              organizationDetails.id,
              PAGE_SIZE,
              assets.map((asset) => asset.id) ?? [],
            )
            .then((response: MixpeekClipSearchResponse | undefined) => {
              // Transform the search results into AlternateTake format
              const takes: AlternateTake[] = transformResultsToTakes(
                response?.results ?? [],
                chapter,
              );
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
    };
    fetchAlternateTakes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapter]);

  const handleReplace = useCallback(
    (take: AlternateTake) => {
      if (!chapter) return;

      const chapterIndex = project.project_clips.findIndex(
        (clip) => clip.id === chapter.id,
      );
      if (chapterIndex === -1) return;

      const newClip: ProjectClip = {
        ...chapter,
        asset_id: take.assetId,
        start_time: take.startTime,
        end_time: take.endTime,
        overview: chapter.overview, // Preserve the original overview for future searches
      };

      const updatedClips = [...project.project_clips];
      updatedClips[chapterIndex] = newClip;

      setClips(updatedClips);
    },
    [chapter, project, setClips],
  );

  const handleUpdateOverview = useCallback(async () => {
    if (!chapter || !newOverview.trim()) return;

    const chapterIndex = project.project_clips.findIndex(
      (clip) => clip.id === chapter.id,
    );
    if (chapterIndex === -1) return;

    const updatedClip: ProjectClip = {
      ...chapter,
      overview: newOverview.trim(),
    };

    const updatedClips = [...project.project_clips];
    updatedClips[chapterIndex] = updatedClip;

    setClips(updatedClips);
    setChapter(updatedClip);
    setIsEditingChapterOverview(false);
  }, [chapter, newOverview, project, setClips, setChapter]);

  const chapterNumber = useMemo(() => {
    return (
      project.project_clips.findIndex((clip) => clip.id === chapter?.id) + 1
    );
  }, [project.project_clips, chapter?.id]);

  // If no chapter is selected or chapter isn't found in the project clips which can happen on chapter delete
  if (!chapter || chapterNumber < 1) {
    return (
      <div className="flex items-center justify-center h-full bg-neutral-900 text-neutral-400">
        <p>No chapter selected</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full overflow-hidden bg-neutral-900">
      <div className="p-4 border-b border-neutral-700">
        <div className="flex items-center justify-between gap-2 mb-1">
          <h2 className="text-lg font-medium text-white">
            Chapter {chapterNumber}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {isEditingChapterOverview ? (
            <div className="flex-1 flex gap-2">
              <input
                type="text"
                value={newOverview}
                onChange={(e) => setNewOverview(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleUpdateOverview();
                  }
                }}
                className="flex-1 px-2 py-1 bg-neutral-800 text-white text-xs rounded border border-neutral-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Enter chapter overview"
                autoFocus
              />
              <button
                onClick={handleUpdateOverview}
                className="text-xs bg-blue-600 hover:bg-blue-700 text-white px-2 py-1 rounded"
              >
                Save
              </button>
              <button
                onClick={() => {
                  setIsEditingChapterOverview(false);
                  setNewOverview(chapter.overview ?? "");
                }}
                className="text-xs px-2 py-1 bg-neutral-700 text-white rounded hover:bg-neutral-600"
              >
                Cancel
              </button>
            </div>
          ) : (
            <>
              <p className="text-sm text-neutral-400 flex-1">
                <span className="text-white">
                  {chapter.overview ?? `Chapter ${chapter.asset_id}`}
                </span>
              </p>
              {chapter.overview && (
                <button
                  onClick={() => {
                    setIsEditingChapterOverview(true);
                    setNewOverview(chapter.overview ?? "");
                  }}
                  className="p-1 text-neutral-400 hover:text-white rounded-full hover:bg-neutral-800"
                >
                  <Pencil className="w-4 h-4 text-white/70" />
                </button>
              )}
            </>
          )}
        </div>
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
                startTime={take.startTime}
                endTime={take.endTime}
                overview={chapter.overview ?? ""}
                variants={take.variants}
                thumbnail={take.thumbnail}
                onReplace={() => {
                  handleReplace(take);
                }}
                isViewing={playingIndex === take.id}
                setIsViewing={(isPlaying) => {
                  if (isPlaying) {
                    setPlayingIndex(take.id);
                    setPlaybackState(false);
                  } else {
                    setPlayingIndex(null);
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
