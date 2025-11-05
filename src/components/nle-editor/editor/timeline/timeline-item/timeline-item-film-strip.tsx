import { hasBeenAborted, WEBCODECS_TIMESCALE } from "@remotion/media-parser";
import { rotateAndResizeVideoFrame } from "@remotion/webcodecs";
import { extractFramesOnWebWorker } from "@remotion/webcodecs/worker";
import React, { useLayoutEffect, useRef, useState } from "react";
import { VideoItem } from "../../items/video/video-item-type";
import { usePreferredLocalUrl } from "../../utils/find-asset-by-id";
import {
  clearOldFrames,
  FrameDatabaseKey,
  getFrameFromFrameDatabase,
  getKeysFromFrameDatabase,
  getTimestampFromFrameDatabaseKey,
  setFrameInFrameDatabase,
} from "../../utils/frame-database";
import { getVisibleFrames } from "../../utils/get-visible-frames";
import { useAssetFromItem, useTimelineContext } from "../../utils/use-context";
import { useTimelineSize } from "../utils/use-timeline-size";
import { TrickplayFilmStrip } from "./timeline-item-film-strip-trickplay";

// Keeping this value outside of the component to not cause bugs when moving across displays.
const DEVICE_PIXEL_RATIO =
  typeof window !== "undefined" ? window.devicePixelRatio : 1;

// May be higher if there is a video item and it has no audio, then it will fill out the item height.
export const FILMSTRIP_HEIGHT_IF_THERE_IS_AUDIO = 46;

const getDurationOfOneImage = ({
  aspectRatio,
  pxPerSecond,
  height,
}: {
  aspectRatio: number;
  pxPerSecond: number;
  height: number;
}) => {
  const widthOfOneFrame = height * aspectRatio;
  return Math.round((widthOfOneFrame / pxPerSecond) * WEBCODECS_TIMESCALE);
};

const fixRounding = (value: number) => {
  if (value % 1 >= 0.49999999) {
    return Math.ceil(value);
  }

  return Math.floor(value);
};

export const getMaxDistanceInWebCodecsUnits = (durationOfOneImage: number) => {
  return (durationOfOneImage / 2) * 10;
};

const calculateTimestampSlots = ({
  fromSeconds,
  toSeconds,
  aspectRatio,
  height,
  pxPerSecond,
  durationOfOneImage,
}: {
  fromSeconds: number;
  toSeconds: number;
  aspectRatio: number;
  height: number;
  pxPerSecond: number;
  durationOfOneImage: number;
}) => {
  const widthOfOneFrame = height * aspectRatio;
  const width = (toSeconds - fromSeconds) * pxPerSecond;
  const framesFitInWidth = Math.ceil(width / widthOfOneFrame + 0.5) + 1;

  const timestampTargets: number[] = [];

  const getTarget = (i: number) => {
    return fromSeconds * WEBCODECS_TIMESCALE + durationOfOneImage * i;
  };

  const getSnappedToDuration = (i: number) => {
    const target = getTarget(i);
    return fixRounding(target / durationOfOneImage) * durationOfOneImage;
  };

  for (let i = 0; i < framesFitInWidth + 1; i++) {
    const snappedToDuration = getSnappedToDuration(i);
    timestampTargets.push(snappedToDuration + 0.5 * durationOfOneImage);
  }

  return {
    timestampTargets,
    firstIndex: fixRounding(getTarget(0) / durationOfOneImage) - 1,
  };
};

const ensureSlots = ({
  filledSlots,
  timestampTargets,
}: {
  filledSlots: Map<number, number | undefined>;
  timestampTargets: number[];
}) => {
  for (const timestamp of timestampTargets) {
    if (!filledSlots.has(timestamp)) {
      filledSlots.set(timestamp, undefined);
    }
  }
};

const drawSlot = ({
  frame,
  ctx,
  filledSlots,
  timestamp,
  slotIndex,
  setAsFilled,
}: {
  frame: VideoFrame;
  ctx: CanvasRenderingContext2D;
  filledSlots: Map<number, number | undefined>;
  timestamp: number;
  slotIndex: number;
  setAsFilled: boolean;
}) => {
  const left = slotIndex * (frame.displayWidth / DEVICE_PIXEL_RATIO);

  ctx.drawImage(
    frame,
    left,
    0,
    frame.displayWidth / DEVICE_PIXEL_RATIO,
    frame.displayHeight / DEVICE_PIXEL_RATIO,
  );
  if (setAsFilled) {
    filledSlots.set(timestamp, frame.timestamp);
  }
};

const getBestFrameFromDatabase = ({
  keys,
  timestamp,
}: {
  keys: FrameDatabaseKey[];
  timestamp: number;
}) => {
  let bestKey: FrameDatabaseKey | undefined;
  let bestDistance = Infinity;
  for (const key of keys) {
    const distance = Math.abs(
      getTimestampFromFrameDatabaseKey(key) - timestamp,
    );
    if (distance < bestDistance) {
      bestDistance = distance;
      bestKey = key;
    }
  }

  if (!bestKey) {
    return null;
  }
  return { bestKey, bestDistance };
};

const fillWithBestPossibleFrame = ({
  keys,
  timestamp,
  filledSlots,
  ctx,
  slotIndex,
  maxDistanceInWebCodecsUnits,
}: {
  keys: FrameDatabaseKey[];
  timestamp: number;
  filledSlots: Map<number, number | undefined>;
  ctx: CanvasRenderingContext2D;
  slotIndex: number;
  maxDistanceInWebCodecsUnits: number;
}) => {
  const best = getBestFrameFromDatabase({
    keys,
    timestamp,
  });

  if (!best) {
    return;
  }

  const frame = getFrameFromFrameDatabase(best.bestKey);
  if (!frame) {
    throw new Error("Frame not found");
  }

  const alreadyFilled = filledSlots.get(timestamp);

  // Don't fill if a closer frame was already drawn
  if (
    alreadyFilled !== undefined &&
    Math.abs(alreadyFilled - timestamp) <=
      Math.abs(frame.frame.timestamp - timestamp)
  ) {
    return;
  }

  frame.lastUsed = Date.now();

  drawSlot({
    ctx,
    frame: frame.frame,
    filledSlots,
    timestamp,
    slotIndex,
    setAsFilled: best.bestDistance <= maxDistanceInWebCodecsUnits,
  });
};

const fillWithCachedFrames = ({
  ctx,
  filledSlots,
  src,
  slotsToFill,
  maxDistanceInWebCodecsUnits,
}: {
  ctx: CanvasRenderingContext2D;
  filledSlots: Map<number, number | undefined>;
  src: string;
  slotsToFill: number[];
  maxDistanceInWebCodecsUnits: number;
}) => {
  const keys = getKeysFromFrameDatabase().filter((k) => k.startsWith(src));

  for (const timestamp of slotsToFill) {
    fillWithBestPossibleFrame({
      keys,
      timestamp,
      filledSlots,
      ctx,
      slotIndex: slotsToFill.indexOf(timestamp),
      maxDistanceInWebCodecsUnits,
    });
  }
};

const fillFrameWhereItFits = ({
  frame,
  filledSlots,
  ctx,
  durationOfOneImage,
}: {
  frame: VideoFrame;
  filledSlots: Map<number, number | undefined>;
  ctx: CanvasRenderingContext2D;
  durationOfOneImage: number;
}) => {
  const slots = Array.from(filledSlots.keys());
  const maxDistanceInWebCodecsUnits =
    getMaxDistanceInWebCodecsUnits(durationOfOneImage);

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
    const doesSatisfyMaxTimeDeviation =
      Math.abs(slot - frame.timestamp) <= maxDistanceInWebCodecsUnits;
    if (!doesSatisfyMaxTimeDeviation) {
      continue;
    }

    const filled = filledSlots.get(slot);
    // Don't fill if a better timestamp was already filled
    if (
      filled !== undefined &&
      Math.abs(filled - slot) <= Math.abs(filled - frame.timestamp)
    ) {
      continue;
    }

    drawSlot({
      ctx,
      frame,
      filledSlots,
      timestamp: slot,
      slotIndex: i,
      setAsFilled: doesSatisfyMaxTimeDeviation,
    });
  }
};

const saveFrameToDatabase = ({
  frame,
  src,
  scale,
  timestamp,
}: {
  frame: VideoFrame;
  src: string;
  scale: number;
  timestamp: number;
}) => {
  const transformed = rotateAndResizeVideoFrame({
    frame,
    resizeOperation: {
      mode: "scale",
      scale,
    },
    rotation: 0,
    needsToBeMultipleOfTwo: false,
  });

  if (transformed !== frame) {
    frame.close();
  }

  setFrameInFrameDatabase({
    src,
    timestamp,
    frame: transformed,
  });

  return transformed;
};

export const WebCodecsFilmStrip: React.FC<{
  readonly aspectRatio: number;
  readonly pxPerSecond: number;
  readonly fromSeconds: number;
  readonly toSeconds: number;
  readonly roundedDifference: number;
  readonly height: number;
  readonly src: string;
  durationOfAssetInSeconds: number;
  shouldDebug?: boolean;
  itemId?: string;
  assetId?: string;
}> = ({
  aspectRatio,
  pxPerSecond,
  fromSeconds,
  toSeconds,
  roundedDifference,
  height,
  src,
  durationOfAssetInSeconds,
  shouldDebug = false,
  itemId,
  assetId,
}) => {
  const durationOfOneImage = getDurationOfOneImage({
    aspectRatio,
    pxPerSecond,
    height,
  });
  const { timestampTargets, firstIndex } = calculateTimestampSlots({
    fromSeconds,
    aspectRatio,
    pxPerSecond,
    height,
    toSeconds,
    durationOfOneImage,
  });

  const [error, setError] = useState<Error | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const extractionInProgress = useRef(false);

  const debugKey = shouldDebug ? `item:${itemId}_asset:${assetId}_${fromSeconds.toFixed(2)}` : '';
  
  if (shouldDebug) {
    // eslint-disable-next-line no-console
    console.log(`[Filmstrip] Render - extractionInProgress: ${extractionInProgress.current}`);
  }

  const widthOfOneFrame = Math.round(height * aspectRatio);
  const visualizationWidth = widthOfOneFrame * timestampTargets.length;

  const virtualOffset = firstIndex * widthOfOneFrame;
  const pxOffset = pxPerSecond * fromSeconds;

  const xOfFirstSlot = virtualOffset - pxOffset - roundedDifference;

  const timestampTargetString = timestampTargets.join(",");

  useLayoutEffect(() => {
    if (error) {
      return;
    }

    const { current } = ref;
    if (!current) {
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(visualizationWidth);
    canvas.height = height;
    canvas.style.width = `${Math.ceil(visualizationWidth)}px`;
    canvas.style.height = `${height}px`;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    current.appendChild(canvas);

    // desired-timestamp -> filled-timestamp
    const filledSlots = new Map<number, number | undefined>();

    const cleanup = () => {
      current.removeChild(canvas);
    };

    const timestampTargetSplit = timestampTargetString.split(",").map(Number);

    ensureSlots({
      filledSlots,
      timestampTargets: timestampTargetSplit,
    });

    const maxDistanceInWebCodecsUnits =
      getMaxDistanceInWebCodecsUnits(durationOfOneImage);

    if (shouldDebug) {
      // eslint-disable-next-line no-console
      console.log(`[Filmstrip] ===== DEBUGGING FILMSTRIP =====`);
      // eslint-disable-next-line no-console
      console.log(`[Filmstrip] Item ID: ${itemId}, Asset ID: ${assetId}`);
      // eslint-disable-next-line no-console
      console.log(`[Filmstrip] Initial state:`, {
        src,
        fromSeconds,
        toSeconds,
        clipDuration: toSeconds - fromSeconds,
        durationOfOneImage: durationOfOneImage / WEBCODECS_TIMESCALE,
        maxDistanceSeconds: maxDistanceInWebCodecsUnits / WEBCODECS_TIMESCALE,
        allSlots: timestampTargetSplit.map(t => t / WEBCODECS_TIMESCALE),
        totalSlots: timestampTargetSplit.length,
      });
      
      // Log the calculation details for the first few slots to understand the snapping
      // eslint-disable-next-line no-console
      console.log(`[Filmstrip] First slot calculation details:`, {
        firstIndex,
        widthOfOneFrame,
        virtualOffset,
        pxOffset,
        xOfFirstSlot,
        rawFirstTarget: fromSeconds * WEBCODECS_TIMESCALE,
        snappedFirstSlot: timestampTargetSplit[0] / WEBCODECS_TIMESCALE,
      });
    }

    fillWithCachedFrames({
      ctx,
      filledSlots,
      src,
      slotsToFill: Array.from(filledSlots.keys()),
      maxDistanceInWebCodecsUnits,
    });

    const unfilled = Array.from(filledSlots.keys()).filter(
      (timestamp) => filledSlots.get(timestamp) === undefined,
    );

    if (shouldDebug) {
      const filled = Array.from(filledSlots.keys()).filter(
        (timestamp) => filledSlots.get(timestamp) !== undefined,
      );
      // eslint-disable-next-line no-console
      console.log(`[Filmstrip] After cache fill:`, {
        filledCount: filled.length,
        unfilledCount: unfilled.length,
        firstFilledSlots: filled.map(t => ({
          slot: t / WEBCODECS_TIMESCALE,
          actual: filledSlots.get(t)! / WEBCODECS_TIMESCALE,
        })),
        firstUnfilledSlots: unfilled.map(t => t / WEBCODECS_TIMESCALE),
      });
    }

    // Don't extract frames if all slots are filled
    if (unfilled.length === 0) {
      return cleanup;
    }

    clearOldFrames();

    const controller = new AbortController();
    extractionInProgress.current = true;

    if (shouldDebug) {
      // eslint-disable-next-line no-console
      console.log(`[Filmstrip] Starting frame extraction...`);
    }

    extractFramesOnWebWorker({
      acknowledgeRemotionLicense: true,
      timestampsInSeconds: () => {
        ensureSlots({
          filledSlots,
          timestampTargets: timestampTargetSplit,
        });

        const unfilledNow = Array.from(filledSlots.keys()).filter(
          (timestamp) => filledSlots.get(timestamp) === undefined,
        );

        const requestedTimestamps = unfilledNow.map((timestamp) =>
          Math.min(timestamp / WEBCODECS_TIMESCALE, durationOfAssetInSeconds),
        );

        if (shouldDebug) {
          // eslint-disable-next-line no-console
          console.log(`[Filmstrip] Requesting extraction for ${requestedTimestamps.length} frames:`, {
            firstTen: requestedTimestamps.slice(0, 10),
            clipStartSeconds: fromSeconds,
          });
        }

        return requestedTimestamps;
      },
      src,
      onFrame: (frame) => {
        const scale = (height / frame.displayHeight) * DEVICE_PIXEL_RATIO;

        const transformed = saveFrameToDatabase({
          frame,
          src,
          scale,
          timestamp: frame.timestamp,
        });

        const beforeFill = shouldDebug ? Array.from(filledSlots.keys()).filter(
          (timestamp) => filledSlots.get(timestamp) === undefined,
        ).length : 0;

        const beforeUnfilledSlots = shouldDebug ? Array.from(filledSlots.keys()).filter(
          (timestamp) => filledSlots.get(timestamp) === undefined,
        ) : [];

        fillFrameWhereItFits({
          ctx,
          filledSlots,
          frame: transformed,
          durationOfOneImage,
        });

        const afterFill = shouldDebug ? Array.from(filledSlots.keys()).filter(
          (timestamp) => filledSlots.get(timestamp) === undefined,
        ).length : 0;

        if (shouldDebug) {
          const slotsFilled = beforeFill - afterFill;
          if (slotsFilled > 0) {
            const whichSlots = beforeUnfilledSlots.filter(
              t => filledSlots.get(t) !== undefined
            ).map(t => t / WEBCODECS_TIMESCALE);
            // eslint-disable-next-line no-console
            console.log(`[Filmstrip] Frame at ${frame.timestamp / WEBCODECS_TIMESCALE}s filled ${slotsFilled} slot(s): ${whichSlots.join(', ')}`);
          } else {
            // eslint-disable-next-line no-console
            console.warn(`[Filmstrip] Frame at ${frame.timestamp / WEBCODECS_TIMESCALE}s did NOT fill any slots (too far from all targets, maxDist: ${maxDistanceInWebCodecsUnits / WEBCODECS_TIMESCALE}s)`);
          }
        }
      },
      signal: controller.signal,
    })
      .then(() => {
        // Some frames we could not fill, maybe because it's a screen recording and the timestamp
        // is not close enough to the target timestamp.
        const unfilledNow = Array.from(filledSlots.keys()).filter(
          (timestamp) => filledSlots.get(timestamp) === undefined,
        );

        if (shouldDebug) {
          // eslint-disable-next-line no-console
          console.log(`[Filmstrip] After extraction, unfilled slots:`, {
            count: unfilledNow.length,
            allUnfilledSlots: unfilledNow.map(t => t / WEBCODECS_TIMESCALE),
          });
        }

        if (unfilledNow.length > 0) {
          const keys = getKeysFromFrameDatabase().filter((k) =>
            k.startsWith(src),
          );

          if (shouldDebug) {
            const allDbFrames = keys.map(k => getTimestampFromFrameDatabaseKey(k) / WEBCODECS_TIMESCALE).sort((a, b) => a - b);
            // eslint-disable-next-line no-console
            console.log(`[Filmstrip] Available frames in DB for cloning:`, {
              count: keys.length,
              allFrames: allDbFrames,
              firstUnfilledSlot: unfilledNow[0] / WEBCODECS_TIMESCALE,
              clipStartSeconds: fromSeconds,
            });
          }

          for (const timestamp of unfilledNow) {
            const best = getBestFrameFromDatabase({
              keys,
              timestamp,
            });

            if (!best) {
              if (shouldDebug) {
                // eslint-disable-next-line no-console
                console.warn(`[Filmstrip] No frame found for slot at ${timestamp / WEBCODECS_TIMESCALE}s`);
              }
              continue;
            }

            const frame = getFrameFromFrameDatabase(best.bestKey);
            if (!frame) {
              throw new Error("Frame not found");
            }

            if (shouldDebug) {
              const frameTs = getTimestampFromFrameDatabaseKey(best.bestKey);
              // eslint-disable-next-line no-console
              console.log(`[Filmstrip] Cloning frame ${frameTs / WEBCODECS_TIMESCALE}s for slot ${timestamp / WEBCODECS_TIMESCALE}s (distance: ${best.bestDistance / WEBCODECS_TIMESCALE}s)`);
            }

            const clonedFrame = saveFrameToDatabase({
              frame: frame.frame.clone(),
              src,
              scale: 1,
              timestamp,
            });

            // Immediately draw the cloned frame to fill this slot
            drawSlot({
              ctx,
              frame: clonedFrame,
              filledSlots,
              timestamp,
              slotIndex: Array.from(filledSlots.keys()).indexOf(timestamp),
              setAsFilled: true,
            });
          }
        }

        // Fill the slots with the frames we have in the database, allowing any deviation
        // Use a much larger threshold for the final fallback to ensure we fill all slots
        const relaxedMaxDistance = maxDistanceInWebCodecsUnits * 10;
        fillWithCachedFrames({
          ctx,
          filledSlots,
          src,
          slotsToFill: Array.from(filledSlots.keys()),
          maxDistanceInWebCodecsUnits: relaxedMaxDistance,
        });

        if (shouldDebug) {
          const stillUnfilled = Array.from(filledSlots.keys()).filter(
            (timestamp) => filledSlots.get(timestamp) === undefined,
          );
          const filled = Array.from(filledSlots.entries()).filter(
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            ([_, value]) => value !== undefined,
          );
          // eslint-disable-next-line no-console
          console.log(`[Filmstrip] Final state:`, {
            totalSlots: filledSlots.size,
            filled: filled.length,
            unfilled: stillUnfilled.length,
            unfilledSlots: stillUnfilled.map(t => t / WEBCODECS_TIMESCALE),
            filledSlots: filled.map(([slot, actual]) => ({
              slot: slot / WEBCODECS_TIMESCALE,
              actualFrame: actual! / WEBCODECS_TIMESCALE,
              diff: Math.abs(slot - actual!) / WEBCODECS_TIMESCALE,
            })),
          });
          
          if (stillUnfilled.length > 0) {
            // eslint-disable-next-line no-console
            console.error(`[Filmstrip] ⚠️ ${stillUnfilled.length} SLOTS REMAIN BLACK - these will appear as black keyframes`);
          }
          
          // eslint-disable-next-line no-console
          console.log(`[Filmstrip] ===== EXTRACTION COMPLETE =====`);
        }
        extractionInProgress.current = false;
      })
      .catch((e) => {
        extractionInProgress.current = false;
        
        if (hasBeenAborted(e)) {
          if (shouldDebug) {
            // eslint-disable-next-line no-console
            console.warn(`[Filmstrip] ===== EXTRACTION ABORTED =====`);
          }
          return;
        }

        // eslint-disable-next-line no-console
        console.error(`Failed to extract frames for ${src}: ${e}`);

        // Even if extraction failed, try to fill with any available cached frames
        const unfilledNow = Array.from(filledSlots.keys()).filter(
          (timestamp) => filledSlots.get(timestamp) === undefined,
        );
        if (unfilledNow.length > 0) {
          const relaxedMaxDistance = maxDistanceInWebCodecsUnits * 10;
          fillWithCachedFrames({
            ctx,
            filledSlots,
            src,
            slotsToFill: unfilledNow,
            maxDistanceInWebCodecsUnits: relaxedMaxDistance,
          });
        }

        setError(e);
      })
      .finally(() => {
        clearOldFrames();
      });

    return () => {
      if (shouldDebug && extractionInProgress.current) {
        // eslint-disable-next-line no-console
        console.warn(`[Filmstrip] ⚠️ CLEANUP ABORTING IN-PROGRESS EXTRACTION - Effect re-running due to dependency change`);
      }
      controller.abort();
      cleanup();
    };
  }, [
    aspectRatio,
    error,
    src,
    visualizationWidth,
    height,
    timestampTargetString,
    pxPerSecond,
    widthOfOneFrame,
    durationOfOneImage,
    durationOfAssetInSeconds,
    debugKey,
    shouldDebug,
    fromSeconds,
    toSeconds,
    itemId,
    assetId,
    firstIndex,
    virtualOffset,
    pxOffset,
    xOfFirstSlot,
  ]);

  const containerStyle = React.useMemo<React.CSSProperties>(
    () => ({
      height,
      position: "absolute",
      top: 0,
      left: 0,
      width: "100%",
      userSelect: "none",
      pointerEvents: "none",
      marginLeft: xOfFirstSlot,
    }),
    [height, xOfFirstSlot],
  );

  return <div ref={ref} style={containerStyle} />;
};

export const TimelineItemFilmStrip: React.FC<{
  readonly item: VideoItem;
  readonly startFrom: number;
  readonly durationInFrames: number;
  readonly fps: number;
  readonly roundedDifference: number;
  readonly height: number;
  readonly playbackRate: number;
}> = ({
  startFrom,
  durationInFrames,
  fps,
  roundedDifference,
  height,
  item,
  playbackRate,
}) => {
  const { timelineWidth } = useTimelineSize();
  const { durationInFrames: totalDurationInFrames } = useTimelineContext();
  const visibleFrames = getVisibleFrames({
    fps: fps,
    totalDurationInFrames,
  });
  if (timelineWidth === null) {
    throw new Error("Timeline width is null");
  }

  const fromSeconds = startFrom / fps;
  const toSeconds = (startFrom + durationInFrames * playbackRate) / fps;

  const pxPerSecond = timelineWidth / (visibleFrames / fps) / playbackRate;

  const asset = useAssetFromItem(item);
  if (asset.type !== "video") {
    throw new Error("Asset is not a video");
  }

  // Call all hooks before any conditional returns (Rules of Hooks)
  const src = usePreferredLocalUrl(asset);

  // Route to trickplay if available, otherwise WebCodecs
  if (asset.trickplayUrl) {
    console.log("asset.trickplayUrl", asset.trickplayUrl);
    return (
      <TrickplayFilmStrip
        aspectRatio={asset.width / asset.height}
        pxPerSecond={pxPerSecond}
        fromSeconds={fromSeconds}
        toSeconds={toSeconds}
        roundedDifference={roundedDifference}
        height={height}
        item={item}
      />
    );
  } else {
    console.log("no trickplayUrl for item", item.id);
  }
  
  // Fallback to WebCodecs
  const shouldDebug = 
    item.id === 'e6465d41-c102-4c5a-9f54-f0c3b460f644' || 
    asset.id === '173761' ||
    asset.id.toString() === '173761';

  return (
    <WebCodecsFilmStrip
      aspectRatio={asset.width / asset.height}
      pxPerSecond={pxPerSecond}
      fromSeconds={fromSeconds}
      toSeconds={toSeconds}
      roundedDifference={roundedDifference}
      height={height}
      src={src}
      durationOfAssetInSeconds={asset.durationInSeconds}
      shouldDebug={shouldDebug}
      itemId={item.id}
      assetId={asset.id}
    />
  );
};
