import { useCallback, useEffect, useState } from "react";
import type { Project, ProjectClip } from "@/types/project";
import projectsService from "@/services/projects.service";

export function useClipActions(
  clips: ProjectClip[],
  setClips: (c: ProjectClip[]) => void,
  setScrubTime: (t: number) => void,
  onSeek: (t: number) => void,
  project: Project,
  onClipSelection: (clip: ProjectClip | null) => void,
  setPlaybackState: (b: boolean) => void,
) {
  const [timelineSelectedClipId, setTimelineSelectedClipId] = useState<
    number | null
  >(null);
  const [isDraggingClip, setIsDraggingClip] = useState(false);
  /** Drag-reorder handler */
  const moveClip = useCallback(
    (dragIndex: number, hoverIndex: number) => {
      const updated = [...clips];
      const [removed] = updated.splice(dragIndex, 1);
      updated.splice(hoverIndex, 0, removed);
      const reordered = updated.map((clip, index) => ({
        ...clip,
        position: index,
      }));
      setClips(reordered);
    },
    [clips, setClips],
  );

  /** Trim clip in place */
  const updateClipTimes = useCallback(
    (
      clipId: number,
      newStart: number,
      newEnd: number,
      side?: "start" | "end",
    ) => {
      const clipIndex = clips.findIndex((c) => c.id === clipId);
      if (clipIndex === -1) return;
      const updated = clips.map((c) =>
        c.id === clipId ? { ...c, start_time: newStart, end_time: newEnd } : c,
      );

      let totalTime = 0;
      // sum the total time of all clips
      totalTime = updated
        .slice(0, clipIndex)
        .reduce((acc, c) => acc + (c.end_time - c.start_time), 0);

      if (side === "end") {
        totalTime += newEnd - newStart - 0.1;
      }
      setClips(updated);
      setIsDraggingClip(true);
      setScrubTime(totalTime);
      onSeek(totalTime);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clips, setClips],
  );

  /** Remove clip & re-index */
  const deleteClip = useCallback(
    async (clipId: number) => {
      const clipIndex = clips.findIndex((c) => c.id === clipId);
      const updatedClips = clips.filter((c) => c.id !== clipId);
      // Reindex positions after deletion
      const reindexed = updatedClips.map((clip, index) => ({
        ...clip,
        position: index,
      }));
      await projectsService.deleteProjectClips(project.id, [clipId]);
      setClips(reindexed);

      // Select the next clip if available, otherwise null
      if (timelineSelectedClipId === clipId) {
        if (updatedClips.length > 0) {
          if (clipIndex < updatedClips.length) {
            const nextClip = reindexed[clipIndex];
            setTimelineSelectedClipId(nextClip.id);
            onClipSelection(nextClip);
          } else {
            setTimelineSelectedClipId(null);
            onClipSelection(null);
            onSeek(0);
          }
        } else {
          setTimelineSelectedClipId(null);
          onClipSelection(null);
          onSeek(0);
        }
      }
    },
    [
      clips,
      project.id,
      setClips,
      timelineSelectedClipId,
      setTimelineSelectedClipId,
      onClipSelection,
      onSeek,
    ],
  );

  const handleClipClick = (clip: ProjectClip) => {
    setTimelineSelectedClipId(clip.id);
    setPlaybackState(false);
    onClipSelection(clip);
  };

  // Handle keyboard events for deletion
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Delete or Backspace key
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        timelineSelectedClipId !== null
      ) {
        // Prevent deletion when typing in input fields
        if (
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        ) {
          return;
        }
        deleteClip(timelineSelectedClipId);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [timelineSelectedClipId, deleteClip]);

  return {
    isDraggingClip,
    setIsDraggingClip,
    moveClip,
    updateClipTimes,
    deleteClip,
    setTimelineSelectedClipId,
    timelineSelectedClipId,
    handleClipClick,
  };
}
