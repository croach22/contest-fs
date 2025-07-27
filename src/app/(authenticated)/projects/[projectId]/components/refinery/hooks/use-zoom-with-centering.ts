import { RefObject, useEffect, useRef } from "react";
import { TIMELINE_PADDING } from "../components/timeline/constants";

export function useZoomWithCentering(
  containerRef: RefObject<HTMLDivElement>,
  currentTime: number,
  duration: number,
  effectivePixelsPerSecond: number,
  zoom: number,
) {
  const prevZoomRef = useRef(zoom);
  const prevPixelsPerSecondRef = useRef(effectivePixelsPerSecond);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !duration) return;

    const hasZoomChanged = prevZoomRef.current !== zoom;
    const hasPixelsPerSecondChanged =
      prevPixelsPerSecondRef.current !== effectivePixelsPerSecond;

    if (hasZoomChanged || hasPixelsPerSecondChanged) {
      // Calculate the playback bar position in pixels
      const playbackBarPosition =
        currentTime * effectivePixelsPerSecond + TIMELINE_PADDING;

      // Get the container width
      const containerWidth = container.clientWidth;

      // Calculate the scroll position to center the playback bar
      // We don't perfectly center but use a proportional position
      // that correlates to where the playbar is in relation to the total duration
      const timeRatio = currentTime / duration;

      // Use a blend between centering and proportional positioning
      // At the beginning of the timeline (timeRatio close to 0), center more aggressively
      // As we move through the timeline, allow more natural positioning
      const centeringWeight = Math.max(0.3, 1 - timeRatio * 1.5);
      const centeredPosition = playbackBarPosition - containerWidth / 2;
      const proportionalPosition =
        playbackBarPosition - containerWidth * (0.3 + timeRatio * 0.4);

      const targetScrollLeft =
        centeredPosition * centeringWeight +
        proportionalPosition * (1 - centeringWeight);

      // Ensure we don't scroll beyond the boundaries
      const maxScrollLeft = container.scrollWidth - containerWidth;
      const finalScrollLeft = Math.max(
        0,
        Math.min(maxScrollLeft, targetScrollLeft),
      );

      container.scrollLeft = finalScrollLeft;

      // Update refs for next comparison
      prevZoomRef.current = zoom;
      prevPixelsPerSecondRef.current = effectivePixelsPerSecond;
    }
  }, [containerRef, currentTime, duration, effectivePixelsPerSecond, zoom]);
}
