import { RefObject, useCallback, useEffect, useRef, useState } from "react";
import { TIMELINE_PADDING } from "../components/timeline/constants";

export function useScrollSync(
  containerRef: RefObject<HTMLDivElement>,
  currentTime: number,
  pxPerSec: number,
  playback: boolean,
) {
  const manualScrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [isManualScrolling, setIsManualScrolling] = useState(false);

  useEffect(() => {
    if (!containerRef.current || !playback || isManualScrolling) return;
    const container = containerRef.current;
    const x = currentTime * pxPerSec + TIMELINE_PADDING;
    const w = container.clientWidth;
    if (
      x > container.scrollLeft + w * 0.7 ||
      x < container.scrollLeft + w * 0.3
    ) {
      container.scrollLeft = Math.max(0, x - w / 2);
    }
  }, [currentTime, pxPerSec, playback, isManualScrolling, containerRef]);

  useEffect(() => {
    return () => {
      if (manualScrollTimeoutRef.current) {
        clearTimeout(manualScrollTimeoutRef.current);
      }
    };
  }, []);

  const handleContainerScroll = useCallback(() => {
    setIsManualScrolling(true);

    if (manualScrollTimeoutRef.current) {
      clearTimeout(manualScrollTimeoutRef.current);
    }

    manualScrollTimeoutRef.current = setTimeout(() => {
      setIsManualScrolling(false);
    }, 3000);
  }, []);

  return { handleContainerScroll };
}
