import React, { createContext, useCallback, useContext, useState } from "react";
import type { PlayerRef } from "@remotion/player";
import { prefetchSpriteSheets } from "@/hooks/use-sprites";

interface PlayerScrubContextType {
  loadSegmentVideo: (options: {
    trickplayUrl: string;
    currentTime: number;
    itemId?: string | null;
    timelineFrame?: number | null;
  }) => void;
  updateSegmentTime: (options: {
    currentTime: number;
    itemId?: string | null;
    timelineFrame?: number | null;
  }) => void;
  closeVideoOverlay: () => void;
  overlayState: {
    isVisible: boolean;
    trickplayUrl: string | null;
    currentTime: number;
    itemId: string | null;
    timelineFrame: number | null;
  };
  isAvailable: boolean;
  playerRef?: React.RefObject<PlayerRef | null> | null;
}

const PlayerScrubContext = createContext<PlayerScrubContextType | null>(null);

export const usePlayerScrubContext = () => {
  const context = useContext(PlayerScrubContext);
  return (
    context || {
      loadSegmentVideo: () => {},
      updateSegmentTime: () => {},
      closeVideoOverlay: () => {},
      overlayState: {
        isVisible: false,
        trickplayUrl: null,
        currentTime: 0,
        itemId: null,
        timelineFrame: null,
      },
      isAvailable: false,
    }
  );
};

interface PlayerScrubProviderProps {
  children: React.ReactNode;
  playerRef?: React.RefObject<PlayerRef | null> | null;
}

export const PlayerScrubProvider: React.FC<PlayerScrubProviderProps> = ({
  children,
  playerRef,
}) => {
  const [overlayState, setOverlayState] = useState<{
    isVisible: boolean;
    trickplayUrl: string | null;
    currentTime: number;
    itemId: string | null;
    timelineFrame: number | null;
  }>({
    isVisible: false,
    trickplayUrl: null,
    currentTime: 0,
    itemId: null,
    timelineFrame: null,
  });

  const syncTimelineFrame = useCallback(
    (frame: number | null | undefined) => {
      if (!playerRef?.current) {
        return;
      }

      if (typeof frame !== "number" || !Number.isFinite(frame)) {
        return;
      }

      const safeFrame = Math.max(0, Math.round(frame));
      playerRef.current.seekTo(safeFrame);
    },
    [playerRef],
  );

  const loadSegmentVideo = ({
    trickplayUrl,
    currentTime,
    itemId = null,
    timelineFrame = null,
  }: {
    trickplayUrl: string;
    currentTime: number;
    itemId?: string | null;
    timelineFrame?: number | null;
  }) => {
    prefetchSpriteSheets(trickplayUrl);
    setOverlayState({
      isVisible: true,
      trickplayUrl,
      currentTime,
      itemId,
      timelineFrame,
    });
    syncTimelineFrame(timelineFrame);
  };

  const updateSegmentTime = ({
    currentTime,
    itemId,
    timelineFrame,
  }: {
    currentTime: number;
    itemId?: string | null;
    timelineFrame?: number | null;
  }) => {
    setOverlayState((prev) => ({
      ...prev,
      currentTime,
      itemId: itemId ?? prev.itemId,
      timelineFrame: timelineFrame ?? prev.timelineFrame,
    }));
    syncTimelineFrame(timelineFrame);
  };

  const closeVideoOverlay = () => {
    setOverlayState((prev) => ({ ...prev, isVisible: false }));
  };

  const value: PlayerScrubContextType = {
    loadSegmentVideo,
    updateSegmentTime,
    closeVideoOverlay,
    overlayState,
    isAvailable: true,
    playerRef,
  };

  return (
    <PlayerScrubContext.Provider value={value}>
      {children}
    </PlayerScrubContext.Provider>
  );
};
