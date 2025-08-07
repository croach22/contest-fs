"use client";

import { FC, useEffect, useRef, useState } from "react";
import type { ProjectClip } from "@/types/project";
import type { Asset } from "@/types/asset";
import ChapterTakes from "./chapter-takes";
import { AddChapterSection } from "./add-chapter";
import { useAuthContext } from "@/context/auth.context";
import { formatTimeSecond } from "@/lib/utils";

interface OutlineProps {
  assets: Asset[];
  clips: ProjectClip[];
  setClips: (clips: ProjectClip[]) => void;
  setPlaybackState: (state: boolean) => void;
  currentTime: number;
}

const calculateRelativeTimeRange = (
  clips: ProjectClip[],
  index: number,
): string => {
  const previousClipsDuration = clips
    .slice(0, index)
    .reduce(
      (total, prevClip) => total + (prevClip.end_time - prevClip.start_time),
      0,
    );

  const relativeStartTime = previousClipsDuration;
  const relativeEndTime =
    relativeStartTime + (clips[index].end_time - clips[index].start_time);

  return `${formatTimeSecond(relativeStartTime)} - ${formatTimeSecond(relativeEndTime)} seconds`;
};

const Outline: FC<OutlineProps> = ({
  clips,
  assets,
  setClips,
  setPlaybackState,
  currentTime,
}) => {
  const scrollLock = useRef(false);
  const { organizationDetails } = useAuthContext();
  const [reorderedClips, setReorderedClips] = useState<ProjectClip[]>(clips);
  const [sort, setSort] = useState<
    "relevance" | "created-asc" | "created-desc"
  >("relevance");
  const handleChapterDelete = async (clipId: number) => {
    const updatedClips = clips.filter((c) => c.id !== clipId);
    const reindexed = updatedClips.map((clip, index) => ({
      ...clip,
      position: index,
    }));
    setClips(reindexed);
  };

  useEffect(() => {
    setReorderedClips(clips);
  }, [clips]);

  const handleChapterUpdate = (updatedChapter: ProjectClip) => {
    lockScroll();
    setClips(
      clips.map((c) => (c.id === updatedChapter.id ? updatedChapter : c)),
    );
  };

  const moveChapter = (dragIndex: number, hoverIndex: number) => {
    const draggedClip = clips[dragIndex];
    const updatedClips = [...clips];

    updatedClips.splice(dragIndex, 1);
    updatedClips.splice(hoverIndex, 0, draggedClip);

    setReorderedClips(
      updatedClips.map((clip, index) => ({
        ...clip,
        position: index,
      })),
    );
  };

  const onDrop = () => {
    if (reorderedClips === clips) {
      return;
    }
    lockScroll();
    setClips(reorderedClips);
  };

  const lockScroll = () => {
    scrollLock.current = true;
    setTimeout(() => (scrollLock.current = false), 400);
  };

  useEffect(() => {
    if (scrollLock.current) return;
    // Scroll to the chapter corresponding to the current time
    let accumulatedTime = 0;
    const currentClip = reorderedClips.find((clip) => {
      accumulatedTime += clip.end_time - clip.start_time;
      return currentTime < accumulatedTime;
    });
    if (currentClip) {
      const clipElement = document.getElementById(
        `outline-clip-${currentClip.id}`,
      );
      if (clipElement) {
        clipElement.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
          inline: "center",
        });
      }
    }
  }, [currentTime, reorderedClips]);

  return (
    <div className="flex flex-col gap-1 p-4">
      {organizationDetails?.id &&
        reorderedClips.map((clip, index) => (
          <div key={clip.id} id={`outline-clip-${clip.id}`}>
            <ChapterTakes
              chapter={clip}
              seconds={calculateRelativeTimeRange(reorderedClips, index)}
              index={index}
              assets={assets}
              setChapter={handleChapterUpdate}
              setPlaybackState={setPlaybackState}
              onChapterDelete={handleChapterDelete}
              moveChapter={moveChapter}
              onDrop={onDrop}
              organizationId={organizationDetails.id}
              sort={sort}
              setSort={setSort}
            />
            <AddChapterSection
              onAddChapter={(newClip) => {
                const updated = [
                  ...clips.slice(0, newClip.position), // items before the insertion point
                  newClip,
                  ...clips.slice(newClip.position),
                ].map((c, i) => ({ ...c, position: i })); // re-index

                setClips(updated);
                lockScroll();
              }}
              position={index + 1}
              organizationId={organizationDetails.id}
              assetIds={assets.map((asset) => asset.id)}
            />
          </div>
        ))}
    </div>
  );
};

export default Outline;
