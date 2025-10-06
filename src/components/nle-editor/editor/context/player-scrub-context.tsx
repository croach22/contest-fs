import React, { createContext, useContext, useState } from "react";

interface PlayerScrubContextType {
  loadSegmentVideo: (
    trickplayUrl: string,
    startTime: number,
    endTime: number,
    currentTime: number,
  ) => void;
  updateSegmentTime: (currentTime: number) => void;
  closeVideoOverlay: () => void;
  overlayState: {
    isVisible: boolean;
    trickplayUrl: string | null;
    currentTime: number;
  };
  isAvailable: boolean;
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
      },
      isAvailable: false,
    }
  );
};

interface PlayerScrubProviderProps {
  children: React.ReactNode;
}

export const PlayerScrubProvider: React.FC<PlayerScrubProviderProps> = ({
  children,
}) => {
  const [overlayState, setOverlayState] = useState<{
    isVisible: boolean;
    trickplayUrl: string | null;
    currentTime: number;
  }>({
    isVisible: false,
    trickplayUrl: null,
    currentTime: 0,
  });

  // Note: usePlayerScrub is no longer needed since we're not using seekToTime/seekToProgress

  const loadSegmentVideo = (
    trickplayUrl: string,
    startTime: number,
    endTime: number,
    currentTime: number,
  ) => {
    setOverlayState({
      isVisible: true,
      trickplayUrl,
      currentTime,
    });
  };

  const updateSegmentTime = (currentTime: number) => {
    setOverlayState((prev) => ({ ...prev, currentTime }));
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
  };

  return (
    <PlayerScrubContext.Provider value={value}>
      {children}
    </PlayerScrubContext.Provider>
  );
};
