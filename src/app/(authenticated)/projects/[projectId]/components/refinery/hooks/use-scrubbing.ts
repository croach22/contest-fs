import { RefObject, useEffect } from "react";
import { TIMELINE_PADDING } from "../components/timeline/constants";

export function useScrubbing(
  timelineRef: RefObject<HTMLDivElement>,
  effectivePixelsPerSecond: number,
  duration: number,
  setPlaybackState: (state: boolean) => void,
  scrubTime: number | undefined,
  setScrubTime: (t: number | undefined) => void,
  onSeek: (time: number) => void,
  isDraggingClip: boolean,
) {
  // Helpers
  const getTimeFromClientX = (clientX: number) => {
    if (!timelineRef.current) return 0;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = clientX - rect.left - TIMELINE_PADDING;
    const t = x / effectivePixelsPerSecond;
    return Math.max(0, Math.min(duration, t));
  };

  // Scrubbing handlers
  const startScrub = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const time = getTimeFromClientX(e.clientX);
    setPlaybackState(false);
    setScrubTime(time);
    onSeek(time);
  };

  useEffect(() => {
    if (scrubTime === undefined) return;
    const onMouseMove = (e: MouseEvent) => {
      if (isDraggingClip) return;
      const time = getTimeFromClientX(e.clientX);
      onSeek(time);
      setScrubTime(time);
    };
    const onMouseUp = () => {
      setScrubTime(undefined);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
    return () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrubTime, effectivePixelsPerSecond, onSeek, duration, isDraggingClip]);

  return { startScrub };
}
