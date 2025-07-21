"use client";

import { FC, useState, useEffect, useMemo, useCallback, useRef } from "react";
import { Pencil, Trash, GripVertical, Eye, Speech } from "lucide-react";
import type { ProjectClip } from "@/types/project";
import type { Asset } from "@/types/asset";
import searchService from "@/services/search.service";
import ClipSearchCard from "../clip-search-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDrag, useDrop } from "react-dnd";
import { cn } from "@/lib/utils";
import { AlternateTake, transformResultsToTakes } from "./helper";
import { spliceTranscript } from "@/utils/transcript";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const DRAG_TYPE_OUTLINE_CHAPTER = "DRAG_TYPE_OUTLINE_CHAPTER";

interface ChapterDragItem {
  index: number;
  id: string;
  type: typeof DRAG_TYPE_OUTLINE_CHAPTER;
}

interface ChapterTakesProps {
  chapter: ProjectClip;
  seconds: string;
  index: number;
  assets: Asset[];
  setChapter: (chapter: ProjectClip) => void;
  setPlaybackState: (state: boolean) => void;
  onChapterDelete: (chapterId: number) => void;
  moveChapter: (dragIndex: number, hoverIndex: number) => void;
  onDrop: (index: number) => void;
  organizationId: string;
  sort: "relevance" | "created-asc" | "created-desc";
  setSort: (sort: "relevance" | "created-asc" | "created-desc") => void;
}

const PAGE_SIZE = 25;

const ChapterTakes: FC<ChapterTakesProps> = ({
  chapter,
  seconds,
  assets,
  setChapter,
  setPlaybackState,
  onChapterDelete,
  moveChapter,
  onDrop,
  index,
  organizationId,
  sort,
  setSort,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [alternateTakes, setAlternateTakes] = useState<AlternateTake[]>([]);
  const [sortedAlternateTakes, setSortedAlternateTakes] = useState<
    AlternateTake[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isEditingOverview, setIsEditingOverview] = useState(false);
  const [newOverview, setNewOverview] = useState("");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [hasBeenVisible, setHasBeenVisible] = useState(false);

  const [{ isDragging }, drag] = useDrag({
    type: DRAG_TYPE_OUTLINE_CHAPTER,
    item: { type: DRAG_TYPE_OUTLINE_CHAPTER, index, id: `chapter-${index}` },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const [, drop] = useDrop({
    accept: DRAG_TYPE_OUTLINE_CHAPTER,
    hover(item: ChapterDragItem, monitor) {
      if (!ref.current) {
        return;
      }

      const dragIndex = item.index;
      const hoverIndex = index;

      if (dragIndex === hoverIndex) {
        return;
      }

      const hoverBoundingRect = ref.current?.getBoundingClientRect();

      const hoverMiddleY =
        (hoverBoundingRect.bottom - hoverBoundingRect.top) / 2;

      const clientOffset = monitor.getClientOffset();

      const hoverClientY = clientOffset!.y - hoverBoundingRect.top;

      if (dragIndex < hoverIndex && hoverClientY < hoverMiddleY) {
        return;
      }

      if (dragIndex > hoverIndex && hoverClientY > hoverMiddleY) {
        return;
      }

      moveChapter(dragIndex, hoverIndex);

      item.index = hoverIndex;
    },
    drop: () => {
      onDrop(index);
    },
  });

  drag(drop(ref));

  const assetIds = useMemo(() => {
    return assets.map((a) => a.id);
  }, [assets]);

  const clipSearchCardsSize = useMemo(() => {
    return chapter.search_mode === "conversation"
      ? "w-96 min-w-96"
      : "w-44 min-w-44";
  }, [chapter.search_mode]);

  useEffect(() => {
    if (!ref.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasBeenVisible(true); // mark it as seen
          observer.disconnect(); // stop observing – one-shot
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(ref.current);

    return () => observer.disconnect();
  }, []);

  // Fetch alternate takes when the chapter becomes visible
  useEffect(() => {
    // Only fetch if the chapter has been visible at least once
    if (!hasBeenVisible) return;

    let cancelled = false;
    (async () => {
      if (!organizationId || !chapter.overview) {
        setAlternateTakes([]);
        return;
      }

      if (isLoading) return;
      setIsLoading(true);

      try {
        const res = await searchService.getClipSearchResults(
          chapter.overview,
          chapter.search_mode,
          organizationId,
          PAGE_SIZE,
          assetIds,
        );
        if (!cancelled) {
          setAlternateTakes(
            transformResultsToTakes(res?.results ?? [], chapter),
          );
        }
      } catch (err) {
        console.error("Error fetching alternate takes →", err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasBeenVisible, chapter.overview]);

  useEffect(() => {
    if (alternateTakes.length === 0) return;
    // Sort alternate takes based on the selected sort option
    const sortedTakes = [...alternateTakes].sort((a, b) => {
      const assetA = assets.find((asset) => asset.id === a.assetId);
      const assetB = assets.find((asset) => asset.id === b.assetId);

      if (!assetA || !assetB) return 0; // Fallback if assets not found
      if (sort === "created-asc") {
        const timeCompare = assetA.capture_time.localeCompare(
          assetB?.capture_time,
        );
        if (timeCompare !== 0) return timeCompare;
        return a.startTime - b.startTime;
      } else if (sort === "created-desc") {
        const timeCompare = assetB.capture_time.localeCompare(
          assetA?.capture_time,
        );
        if (timeCompare !== 0) return timeCompare;
        return b.startTime - a.startTime;
      }
      // Default to relevance or any other sorting logic
      // sort by high medium low confidence
      if (a.confidence === b.confidence) return 0;
      if (a.confidence === "high") return -1;
      if (b.confidence === "high") return 1;
      if (a.confidence === "medium") return -1;
      if (b.confidence === "medium") return 1;
      // low confidence last
      if (a.confidence === "low") return 1;
      if (b.confidence === "low") return -1;
      // Fallback to asset ID comparison if confidence is the same
      return assetA.id > assetB.id ? 1 : -1;
    });
    setSortedAlternateTakes(sortedTakes);
  }, [sort, alternateTakes, assets]);

  // Replace take
  const handleReplace = useCallback(
    (take: AlternateTake) => {
      if (!chapter) return;

      const updated: ProjectClip = {
        ...chapter,
        asset_id: take.assetId,
        start_time: take.startTime,
        end_time: take.endTime,
      };

      setChapter(updated);
    },
    [chapter, setChapter],
  );

  // Edit overview
  const saveOverview = useCallback(() => {
    if (!chapter || !newOverview.trim()) return;

    const updated = { ...chapter, overview: newOverview.trim() };

    setChapter(updated);
    setIsEditingOverview(false);
  }, [chapter, newOverview, setChapter]);

  // currentTake and chapterNumber
  const chapterNumber = chapter.position + 1;

  const currentTake: AlternateTake | null = useMemo(() => {
    const asset = assets.find((a) => a.id === chapter?.asset_id);
    if (!asset || !chapter) return null;

    const currentTake = asset.variants?.p1080;
    if (!currentTake) return null;

    const transcript =
      chapter.search_mode === "conversation" && asset.transcription
        ? spliceTranscript(
            asset.transcription,
            chapter.start_time,
            chapter.end_time,
          )
        : "";

    return {
      id: `current-${asset.id}`,
      assetId: asset.id,
      title: `Current Take`,
      thumbnail: currentTake.thumbnail_url ?? "",
      startTime: chapter.start_time,
      endTime: chapter.end_time,
      confidence: "high",
      searchMode: chapter.search_mode,
      transcript,
      variants: asset.variants ?? {},
    };
  }, [assets, chapter]);

  if (!chapter || chapterNumber < 1) {
    return (
      <div className="flex h-full items-center justify-center bg-neutral-900 text-neutral-400">
        No chapter selected
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className={cn(
        "flex flex-col w-full overflow-hidden rounded-lg bg-neutral-800 text-white",
        isDragging && "border-green-500 opacity-50",
      )}
    >
      <section className="flex flex-col gap-4 border-b border-neutral-700 p-4">
        <header className="flex items-baseline">
          <div className="flex items-baseline gap-3 min-w-52">
            <GripVertical className="size-3.5 text-neutral-400" />
            <div className="flex flex-col">
              <span className="text-neutral-100 uppercase font-bold">
                Chapter {chapterNumber}
              </span>
              <p className="text-sm text-neutral-400 font-semibold">
                {seconds}
              </p>
            </div>
          </div>
          {/* Description block */}
          <section className="flex flex-col w-full">
            <div className="flex items-center justify-between">
              {chapter.search_mode === "visual" && (
                <span className="font-medium flex items-center gap-2">
                  <Eye className="size-6" />
                  Visual Description
                </span>
              )}
              {chapter.search_mode === "conversation" && (
                <span className="font-medium flex items-center gap-2">
                  <Speech className="size-6" />
                  Target Dialogue
                </span>
              )}

              <div className="flex items-center gap-2">
                {!isEditingOverview && (
                  <button
                    onClick={() => {
                      setIsEditingOverview(true);
                      setNewOverview(chapter.overview ?? "");
                    }}
                    className="rounded-full p-1 text-neutral-200 hover:bg-neutral-800 hover:text-white"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
                <Button
                  variant="link"
                  onClick={() => onChapterDelete(chapter.id)}
                  title="Delete chapter"
                  className="rounded-full p-0 h-auto text-neutral-200 hover:text-red-400 transition-colors"
                >
                  <Trash className="size-4" />
                </Button>
              </div>
            </div>

            {isEditingOverview ? (
              <div className="flex gap-2">
                <Input
                  autoFocus
                  value={newOverview}
                  onChange={(e) => setNewOverview(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && saveOverview()}
                  className="rounded bg-neutral-800 text-xs md:text-xs h-8 outline-none border-neutral-400 focus:border-neutral-200"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={saveOverview}
                    className="rounded bg-green-500 hover:bg-green-700"
                  >
                    Save
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setIsEditingOverview(false)}
                    className="rounded bg-neutral-700 hover:bg-neutral-600"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-neutral-300">
                {chapter.overview ?? "—"}
              </p>
            )}
          </section>
        </header>
      </section>

      {/* ───────────── Right pane (takes) ───────────── */}
      <section className="flex flex-1 flex-col overflow-hidden">
        {/* Labels */}
        <div className="flex items-center justify-between w-full px-4">
          <div className="flex gap-4 py-4 text-sm font-bold">
            <span className="w-44">Current Take</span>
            <span>
              Alternate Takes{" "}
              {alternateTakes.length > 0 && `(${alternateTakes.length})`}
            </span>
          </div>

          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent className="bg-neutral-800 text-neutral-200">
              <SelectItem value="relevance">Relevance</SelectItem>
              <SelectItem value="created-asc">
                Created (Oldest First)
              </SelectItem>
              <SelectItem value="created-desc">
                Created (Newest First)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Scrollable row */}
        <div className="flex gap-4 px-4 pb-4 items-start">
          {/* Current take first (green ring) */}
          {currentTake ? (
            <ClipSearchCard
              className={`ring-2 ring-green-500 ${clipSearchCardsSize}`}
              assetId={currentTake.assetId}
              title={currentTake.title}
              startTime={currentTake.startTime}
              endTime={currentTake.endTime}
              overview={chapter.overview ?? ""}
              searchMode={chapter.search_mode}
              transcript={currentTake.transcript}
              variants={currentTake.variants}
              isViewing={playingId === currentTake.id}
              draggable={false}
              setIsViewing={(playing) => {
                if (playing) {
                  setPlayingId(currentTake.id);
                  setPlaybackState(false);
                } else setPlayingId(null);
              }}
            />
          ) : (
            <div className="rounded-md flex justify-center items-center ring-2 ring-green-500 w-44 min-w-44 aspect-[9/16] text-neutral-500 text-sm">
              No current take
            </div>
          )}

          {/* Alternate takes */}
          {isLoading ? (
            <div className="flex items-center justify-center w-full h-full">
              <div className="size-12 animate-spin rounded-full border-2 border-t-transparent border-neutral-400" />
            </div>
          ) : (
            <div className="flex overflow-x-auto whitespace-nowrap gap-4 custom-scroll pb-2">
              {sortedAlternateTakes.length ? (
                sortedAlternateTakes.map((take) => (
                  <ClipSearchCard
                    key={take.id}
                    className={`${clipSearchCardsSize}`}
                    assetId={take.assetId}
                    title={take.title}
                    startTime={take.startTime}
                    endTime={take.endTime}
                    overview={chapter.overview ?? ""}
                    searchMode={chapter.search_mode}
                    transcript={take.transcript}
                    variants={take.variants}
                    onReplace={() => handleReplace(take)}
                    isViewing={playingId === take.id}
                    setIsViewing={(playing) => {
                      if (playing) {
                        setPlayingId(take.id);
                        setPlaybackState(false);
                      } else setPlayingId(null);
                    }}
                  />
                ))
              ) : (
                <div className="flex items-center text-sm text-neutral-400">
                  No alternate takes found, try updating the description.
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default ChapterTakes;
