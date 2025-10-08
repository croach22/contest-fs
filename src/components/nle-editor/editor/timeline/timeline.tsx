import { PlayerRef } from "@remotion/player";

import React, { useCallback, useMemo, useState } from "react";
import {
  MAX_AUTOSCROLL_SPEED,
  TIMELINE_HORIZONTAL_PADDING,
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
  FEATURE_SNAPPING_SHORTCUT,
  FEATURE_TIMELINE_SNAPPING,
} from "../flags";
import { BackspaceToDelete } from "../keyboard-shortcuts/backspace-to-delete";
import { CopyPasteLayers } from "../keyboard-shortcuts/copy-paste-layers";
import { DuplicateLayers } from "../keyboard-shortcuts/duplicate-layers";
import { SaveShortcut } from "../keyboard-shortcuts/save-shortcut";
import { SelectAllShortcut } from "../keyboard-shortcuts/select-all-shortcut";
import { SnappingShortcut } from "../keyboard-shortcuts/snapping-shortcut";
import { SpaceToPlayPause } from "../keyboard-shortcuts/space-to-play-pause";
import { UndoRedo } from "../keyboard-shortcuts/undo-redo";
import { MarqueeSelection } from "../marquee-selection";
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
  useAssets,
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
import { TimelineItemPreview } from "./timeline-item/timeline-item-preview";
import { RequireCachedAsset } from "../caching/require-cached-asset";
import { getItemLeftOffset, getItemWidth } from "../utils/position-utils";
import { getAssetFromItem } from "../assets/utils";
import { VideoItem } from "../items/video/video-item-type";

export const Timeline = ({
  playerRef,
}: {
  playerRef: React.RefObject<PlayerRef | null>;
}) => {
  const { durationInFrames } = useTimelineContext();
  const { tracks: tracksInState } = useTracks();
  const { compositionHeight, compositionWidth } = useDimensions();
  const { fps } = useFps();
  const { items: itemsInState } = useAllItems();
  const { activeSnapPoint } = useActiveTimelineSnap();
  const [pendingDropFrame, setPendingDropFrame] = useState<number | null>(null);

  const visibleFrames = getVisibleFrames({
    fps,
    totalDurationInFrames: durationInFrames,
  });

  const previewState = useDragPreview();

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

    return previewState.trackInsertions?.type === "between";
  }, [previewState]);

  const { tracks, items } = useMemo(() => {
    if (!previewState) {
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
    previewsTrackInsertionInbetween,
  ]);

  const tracksAndLayout = useMemo(() => {
    return remainOriginalTrackHeights({
      originalTracks: tracksInState,
      originalItems: itemsInState,
      newTracks: tracks,
      newItems: items,
    });
  }, [tracks, items, tracksInState, itemsInState]);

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

  const { timelineWidth } = useTimelineSize();

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleTimelinePreview = useCallback((frame: number | null) => {
    setPendingDropFrame((prev) => (prev === frame ? prev : frame));
  }, []);

  const dropPreviewStyle = useMemo(() => {
    if (previewState) {
      return null;
    }

    if (pendingDropFrame === null) {
      return null;
    }

    if (timelineWidth === null) {
      return null;
    }

    const visible = visibleFrames;
    if (visible <= 0) {
      return null;
    }

    const clampedFrame = Math.max(0, Math.min(visible, pendingDropFrame));
    const baseLeft = getItemLeftOffset({
      from: clampedFrame,
      totalDurationInFrames: visible,
      timelineWidth,
    });

    const leftWithPadding = baseLeft + TIMELINE_HORIZONTAL_PADDING;
    const defaultDuration = Math.max(1, Math.round(fps));
    const baseWidth = getItemWidth({
      itemDurationInFrames: defaultDuration,
      timelineWidth,
      totalDurationInFrames: visible,
    });

    const trackTop = tracksAndLayout[0]?.top ?? 0;
    const trackHeight =
      tracksAndLayout[0]?.height ?? Math.max(40, timelineHeight - TICKS_HEIGHT);

    const maxLeft = timelineWidth + TIMELINE_HORIZONTAL_PADDING;
    const clampedLeft = Math.min(leftWithPadding, maxLeft);
    const availableWidth = Math.max(0, maxLeft - clampedLeft);
    if (availableWidth <= 0) {
      return null;
    }

    const clampedWidth = Math.min(baseWidth, availableWidth);
    const minimumWidth = Math.min(availableWidth, 12);
    const finalWidth = Math.max(clampedWidth, minimumWidth);

    return {
      left: clampedLeft,
      top: TICKS_HEIGHT + trackTop,
      width: finalWidth,
      height: trackHeight,
      frame: clampedFrame,
      duration: defaultDuration,
    };
  }, [
    previewState,
    pendingDropFrame,
    timelineWidth,
    visibleFrames,
    fps,
    tracksAndLayout,
    timelineHeight,
  ]);

  const dropPreviewItem = useMemo<VideoItem | null>(() => {
    if (!dropPreviewStyle) {
      return null;
    }

    return {
      id: "__drop-preview__",
      type: "video",
      durationInFrames: dropPreviewStyle.duration,
      from: dropPreviewStyle.frame,
      top: 0,
      left: 0,
      width: dropPreviewStyle.width,
      height: dropPreviewStyle.height,
      opacity: 1,
      isDraggingInTimeline: false,
      borderRadius: 0,
      rotation: 0,
      decibelAdjustment: 0,
      playbackRate: 1,
      audioFadeInDurationInSeconds: 0,
      audioFadeOutDurationInSeconds: 0,
      fadeInDurationInSeconds: 0,
      fadeOutDurationInSeconds: 0,
      videoStartFromInSeconds: 0,
      keepAspectRatio: true,
      assetId: "__drop-preview__",
    } as VideoItem;
  }, [dropPreviewStyle]);

  const { assets } = useAssets();
  const dropPreviewAsset = dropPreviewItem
    ? getAssetFromItem({ item: dropPreviewItem, assets })
    : null;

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

    if (previewState.trackInsertions?.type !== "between") {
      return null;
    }

    return previewState.trackInsertions.trackIndex;
  }, [previewState]);

  const snapPoint = previewState?.snapPoint ?? activeSnapPoint;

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
          // onTimelinePreview={handleTimelinePreview}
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
                  {dropPreviewStyle && dropPreviewItem ? (
                    <div
                      className="pointer-events-none absolute z-30 overflow-hidden rounded-sm border border-editor-starter-accent/50 bg-editor-starter-accent/10"
                      style={{
                        left: dropPreviewStyle.left,
                        top: dropPreviewStyle.top,
                        width: dropPreviewStyle.width,
                        height: dropPreviewStyle.height,
                      }}
                    >
                      <div className="h-full w-full opacity-80">
                        {dropPreviewAsset ? (
                          <RequireCachedAsset asset={dropPreviewAsset}>
                            <TimelineItemPreview item={dropPreviewItem} />
                          </RequireCachedAsset>
                        ) : (
                          <div className="h-full w-full bg-editor-starter-panel" />
                        )}
                      </div>
                    </div>
                  ) : null}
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
      </div>
      <SpaceToPlayPause playerRef={playerRef} />
      {FEATURE_BACKSPACE_TO_DELETE && <BackspaceToDelete />}
      {FEATURE_DUPLICATE_LAYERS && <DuplicateLayers />}
      <UndoRedo />
      {FEATURE_SAVE_BUTTON && <SaveShortcut />}
      <CopyPasteLayers playerRef={playerRef} />
      {FEATURE_SELECT_ALL_SHORTCUT && <SelectAllShortcut />}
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
