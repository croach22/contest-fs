import { PlayerRef } from "@remotion/player";

import React, { useEffect, useMemo, useRef } from "react";
import {
  MAX_AUTOSCROLL_SPEED,
  MIN_TIMELINE_ZOOM,
  scrollbarStyle,
} from "../constants";
import { DraggingTimelineItems } from "../drag-overlay";
import { DropHandler } from "../drop-handler";
import {
  FEATURE_BACKSPACE_TO_DELETE,
  FEATURE_DUPLICATE_LAYERS,
  FEATURE_FOLLOW_PLAYHEAD_WHILE_PLAYING,
  FEATURE_MAX_TRIM_INDICATORS,
  FEATURE_SAVE_BUTTON,
  FEATURE_SELECT_ALL_SHORTCUT,
  FEATURE_SPLIT_ITEM,
  FEATURE_SNAPPING_SHORTCUT,
  FEATURE_TIMELINE_SNAPPING,
} from "../flags";
import { BackspaceToDelete } from "../keyboard-shortcuts/backspace-to-delete";
import { CopyPasteLayers } from "../keyboard-shortcuts/copy-paste-layers";
import { DuplicateLayers } from "../keyboard-shortcuts/duplicate-layers";
import { SaveShortcut } from "../keyboard-shortcuts/save-shortcut";
import { SelectAllShortcut } from "../keyboard-shortcuts/select-all-shortcut";
import { SplitTrimShortcuts } from "../keyboard-shortcuts/split-trim-shortcuts";
import { SnappingShortcut } from "../keyboard-shortcuts/snapping-shortcut";
import { SpaceToPlayPause } from "../keyboard-shortcuts/space-to-play-pause";
import { UndoRedo } from "../keyboard-shortcuts/undo-redo";
import { MarqueeSelection } from "../marquee-selection";
import { generateRandomId } from "../utils/generate-random-id";
import { getVisibleFrames } from "../utils/get-visible-frames";
import { useTimelineMarqueeSelectionAndSeek } from "../utils/marquee-selection/use-timeline-marquee-selection-and-seek";
import {
  timelineRightSide,
  timelineScrollContainerRef,
} from "../utils/restore-scroll-after-zoom";
import {
  useActiveTimelineSnap,
  useAllItems,
  useDimensions,
  useFps,
  useTimelineContext,
  useTimelineHeight,
  useTracks,
} from "../utils/use-context";
import { useTimelineContainerAutoScroll } from "../utils/use-timeline-container-auto-scroll";
import { useDragPreview } from "./drag-preview-provider";
import { Playhead } from "./playhead";
import { TimelineSnapIndicators } from "./snap-indicator/timeline-snap-indicators";
import { TICKS_HEIGHT } from "./ticks/constants";
import { TimelineTicks } from "./ticks/ticks";
import { TimelineBackground } from "./timeline-background/timeline-background";
import { TimelineMaxTrimIndicators } from "./timeline-item/timeline-max-trim-indicators/timeline-max-trim-indicators";
import { TimelineFollowPlayheadWhilePlaying } from "./timeline-scroll-while-playing";
import { TimelineScrollableContainer } from "./timeline-scrollable-container";
import { SidePanel } from "./timeline-side-panel/timeline-side-panel";
import { TimelineTracks } from "./timeline-tracks";
import { TimelineUnderlayPreviews } from "./timeline-underlay-previews";
import { applyNewPositionsToState } from "./utils/drag/apply-new-positions-to-state";
import { getTracksHeight } from "./utils/drag/calculate-track-heights";
import { remainOriginalTrackHeights } from "./utils/drag/remain-original-track-heights";
import { useTimelineSize } from "./utils/use-timeline-size";
import { useTimelineZoom } from "./utils/use-timeline-zoom";
import { DotLoader } from "@/components/loader/dotLoader";
import { TrackType } from "../state/types";

export const Timeline = ({
  playerRef,
  isRefreshing = false,
}: {
  playerRef: React.RefObject<PlayerRef | null>;
  isRefreshing?: boolean;
}) => {
  const { durationInFrames } = useTimelineContext();
  const { tracks: tracksInState } = useTracks();
  const { compositionHeight, compositionWidth } = useDimensions();
  const { fps } = useFps();
  const { items: itemsInState } = useAllItems();
  const { activeSnapPoint } = useActiveTimelineSnap();

  const visibleFrames = getVisibleFrames({
    fps,
    totalDurationInFrames: durationInFrames,
  });

  const previewState = useDragPreview();
  const externalPreviewTrackIdRef = useRef<string | null>(null);
  if (externalPreviewTrackIdRef.current === null) {
    externalPreviewTrackIdRef.current = `external-drop-preview-${generateRandomId()}`;
  }
  const isExternalDropPreview = Boolean(
    previewState && previewState.itemsBeingDragged.length === 0,
  );

  const timelineHeight = useTimelineHeight();

  const style = useMemo<React.CSSProperties>(
    () => ({
      height: timelineHeight + TICKS_HEIGHT,
    }),
    [timelineHeight],
  );

  const containerStyles = useMemo<React.CSSProperties>(
    () => ({
      ...scrollbarStyle,
      height: timelineHeight + TICKS_HEIGHT,
    }),
    [timelineHeight],
  );

  // If the user drag would result in a new track being created between two tracks,
  // we only preview it with a line, not a new track since that could result in flickering.
  const previewsTrackInsertionInbetween = useMemo(() => {
    if (!previewState) {
      return false;
    }

    if (isExternalDropPreview) {
      return false;
    }

    return previewState.trackInsertions?.type === "between";
  }, [isExternalDropPreview, previewState]);

  const { tracks, items } = useMemo(() => {
    if (!previewState) {
      return { tracks: tracksInState, items: itemsInState };
    }

    if (isExternalDropPreview) {
      return { tracks: tracksInState, items: itemsInState };
    }

    if (previewsTrackInsertionInbetween) {
      return {
        tracks: tracksInState,
        items: itemsInState,
      };
    }

    return applyNewPositionsToState({
      prevTracks: tracksInState,
      dragPreview: previewState,
      prevItems: itemsInState,
      shouldRemoveEmptyTracks: false,
    });
  }, [
    tracksInState,
    previewState,
    itemsInState,
    isExternalDropPreview,
    previewsTrackInsertionInbetween,
  ]);

  const tracksForLayout = useMemo(() => {
    if (
      !previewState ||
      !isExternalDropPreview ||
      !previewState.trackInsertions
    ) {
      return tracks;
    }

    const placeholderTrack: TrackType = {
      id: externalPreviewTrackIdRef.current ?? generateRandomId(),
      items: [],
      hidden: false,
      muted: false,
    };

    const insert = previewState.trackInsertions;
    if (insert.type === "top") {
      return [placeholderTrack, ...tracks];
    }

    if (insert.type === "bottom") {
      return [...tracks, placeholderTrack];
    }

    const index = Math.max(0, Math.min(insert.trackIndex, tracks.length));
    return [
      ...tracks.slice(0, index),
      placeholderTrack,
      ...tracks.slice(index),
    ];
  }, [isExternalDropPreview, previewState, tracks]);

  const tracksAndLayout = useMemo(() => {
    return remainOriginalTrackHeights({
      originalTracks: tracksInState,
      originalItems: itemsInState,
      newTracks: tracksForLayout,
      newItems: items,
    });
  }, [tracksForLayout, items, tracksInState, itemsInState]);

  const tracksHeight = useMemo(() => {
    return getTracksHeight({ tracks: tracksAndLayout });
  }, [tracksAndLayout]);

  const styles = useMemo(
    () => ({
      minHeight: timelineHeight + TICKS_HEIGHT,
      height: tracksHeight + TICKS_HEIGHT,
    }),
    [tracksHeight, timelineHeight],
  );

  const { timelineWidth, maxZoom, zoomStep } = useTimelineSize();
  const { setZoom } = useTimelineZoom();

  const {
    onPointerDown: onPointerDownEmptySpace,
    rect,
    isDragging: isDraggingMarqueeSelection,
  } = useTimelineMarqueeSelectionAndSeek({
    playerRef,
    timelineWidth,
    timelineScrollableHeight: tracksHeight + TICKS_HEIGHT,
    visibleFrames,
  });

  useTimelineContainerAutoScroll({
    isDragging: isDraggingMarqueeSelection,
    edgeThreshold: 10,
    maxScrollSpeed: MAX_AUTOSCROLL_SPEED,
  });

  const inbetweenTrackIndicators = useMemo(() => {
    if (!previewState) {
      return null;
    }

    if (isExternalDropPreview) {
      return null;
    }

    if (previewState.trackInsertions?.type !== "between") {
      return null;
    }

    return previewState.trackInsertions.trackIndex;
  }, [isExternalDropPreview, previewState]);

  const snapPoint = previewState?.snapPoint ?? activeSnapPoint;

  useEffect(() => {
    const container = timelineScrollContainerRef.current;
    if (!container) {
      return;
    }

    const onWheel = (event: WheelEvent) => {
      if (!event.metaKey && !event.ctrlKey) {
        return;
      }

      if (!container.contains(event.target as Node)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const rawDelta =
        Math.abs(event.deltaY) > Math.abs(event.deltaX)
          ? event.deltaY
          : event.deltaX;

      if (rawDelta === 0) {
        return;
      }

      setZoom((prev) => {
        const deltaScale =
          event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1;
        const delta = rawDelta * deltaScale;
        const normalizedDelta = Math.abs(delta) < 1 ? delta : delta / 100;
        const zoomDelta = normalizedDelta * zoomStep;
        return Math.min(maxZoom, Math.max(MIN_TIMELINE_ZOOM, prev - zoomDelta));
      });
    };

    container.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      container.removeEventListener("wheel", onWheel);
    };
  }, [maxZoom, setZoom, timelineWidth, zoomStep]);

  return (
    <>
      <div
        className={"bg-editor-starter-bg relative h-full w-full select-none"}
        style={style}
      >
        <DropHandler
          playerRef={playerRef}
          compositionHeight={compositionHeight}
          compositionWidth={compositionWidth}
          context="timeline"
        >
          <div
            className="flex h-full w-full overflow-x-scroll overflow-y-scroll"
            style={containerStyles}
            ref={timelineScrollContainerRef}
            onPointerDown={onPointerDownEmptySpace}
          >
            {timelineWidth !== null ? (
              <>
                <SidePanel
                  tracks={tracksAndLayout}
                  inbetweenTrackDropTrackIndex={inbetweenTrackIndicators}
                />
                <div
                  style={styles}
                  ref={timelineRightSide}
                  className="relative h-full"
                >
                  <TimelineTicks
                    visibleFrames={visibleFrames}
                    timelineWidth={timelineWidth}
                  />
                  <TimelineScrollableContainer timelineWidth={timelineWidth}>
                    <TimelineBackground
                      tracks={tracksAndLayout}
                      timelineWidth={timelineWidth}
                      inbetweenTrackDropTrackIndex={inbetweenTrackIndicators}
                    />
                    <TimelineTracks
                      tracks={tracksAndLayout}
                      visibleFrames={visibleFrames}
                      playerRef={playerRef}
                    />
                    {previewState && !previewsTrackInsertionInbetween ? (
                      <TimelineUnderlayPreviews
                        timelineWidth={timelineWidth}
                        simulatedTracks={tracksAndLayout}
                        previewState={previewState}
                      />
                    ) : null}
                    {FEATURE_MAX_TRIM_INDICATORS ? (
                      <TimelineMaxTrimIndicators
                        timelineWidth={timelineWidth}
                      />
                    ) : null}
                    {FEATURE_TIMELINE_SNAPPING && snapPoint ? (
                      <TimelineSnapIndicators
                        timelineWidth={timelineWidth}
                        activeSnapPoint={snapPoint}
                      />
                    ) : null}
                  </TimelineScrollableContainer>
                  <Playhead
                    visibleFrames={visibleFrames}
                    playerRef={playerRef}
                    height={tracksHeight}
                    timelineWidth={timelineWidth}
                    durationInFrames={durationInFrames}
                  />
                  {rect ? <MarqueeSelection selection={rect} /> : null}
                </div>
              </>
            ) : null}
          </div>
        </DropHandler>
        {isRefreshing && (
          <div className="absolute inset-0 bg-neutral-900/80 backdrop-blur-sm z-50 flex items-center justify-center">
            <div className="flex flex-col items-center gap-4">
              <DotLoader />
              <span className="text-neutral-100 text-sm font-medium">
                Updating timeline...
              </span>
            </div>
          </div>
        )}
      </div>
      <SpaceToPlayPause playerRef={playerRef} />
      {FEATURE_BACKSPACE_TO_DELETE && <BackspaceToDelete />}
      {FEATURE_DUPLICATE_LAYERS && <DuplicateLayers />}
      <UndoRedo />
      {FEATURE_SAVE_BUTTON && <SaveShortcut />}
      <CopyPasteLayers playerRef={playerRef} />
      {FEATURE_SELECT_ALL_SHORTCUT && <SelectAllShortcut />}
      {FEATURE_SPLIT_ITEM && <SplitTrimShortcuts playerRef={playerRef} />}
      {FEATURE_TIMELINE_SNAPPING && FEATURE_SNAPPING_SHORTCUT && (
        <SnappingShortcut />
      )}
      <DraggingTimelineItems />
      {FEATURE_FOLLOW_PLAYHEAD_WHILE_PLAYING ? (
        <TimelineFollowPlayheadWhilePlaying
          playerRef={playerRef}
          timelineWidth={timelineWidth}
          visibleFrames={visibleFrames}
        />
      ) : null}
    </>
  );
};
