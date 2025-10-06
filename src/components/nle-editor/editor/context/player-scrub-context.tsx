import { PlayerRef } from "@remotion/player"
import React, { createContext, useContext, useState } from "react"
import { usePlayerScrub } from "../utils/use-player-scrub"
import { VideoOverlay } from "../video-overlay"

interface PlayerScrubContextType {
  seekToTime: (timeInSeconds: number) => void
  seekToProgress: (progress: number) => void
  loadSegmentVideo: (trickplayUrl: string, startTime: number, endTime: number, currentTime: number) => void
  updateSegmentTime: (currentTime: number) => void
  closeVideoOverlay: () => void
  overlayState: {
    isVisible: boolean
    trickplayUrl: string | null
    startTime: number
    endTime: number
    currentTime: number
  }
  isAvailable: boolean
}

const PlayerScrubContext = createContext<PlayerScrubContextType | null>(null)

export const usePlayerScrubContext = () => {
  const context = useContext(PlayerScrubContext)
  return context || {
    seekToTime: () => {},
    seekToProgress: () => {},
    loadSegmentVideo: () => {},
    updateSegmentTime: () => {},
    closeVideoOverlay: () => {},
    overlayState: {
      isVisible: false,
      trickplayUrl: null,
      startTime: 0,
      endTime: 0,
      currentTime: 0,
    },
    isAvailable: false,
  }
}

interface PlayerScrubProviderProps {
  children: React.ReactNode
  playerRef: React.RefObject<PlayerRef | null>
  fps: number
  totalDurationInSeconds: number
  compositionWidth: number
  compositionHeight: number
}

export const PlayerScrubProvider: React.FC<PlayerScrubProviderProps> = ({
  children,
  playerRef,
  fps,
  totalDurationInSeconds,
  compositionWidth,
  compositionHeight,
}) => {
  // Video overlay state
  const [overlayState, setOverlayState] = useState<{
    isVisible: boolean
    trickplayUrl: string | null
    startTime: number
    endTime: number
    currentTime: number
  }>({
    isVisible: false,
    trickplayUrl: null,
    startTime: 0,
    endTime: 0,
    currentTime: 0,
  })

  const { seekToTime, seekToProgress } = usePlayerScrub({
    playerRef,
    fps,
    totalDurationInSeconds,
  })

  // Enhanced loadSegmentVideo that manages overlay state
  const loadSegmentVideo = (trickplayUrl: string, startTime: number, endTime: number, currentTime: number) => {
    setOverlayState({
      isVisible: true,
      trickplayUrl,
      startTime,
      endTime,
      currentTime,
    })
  }

  const updateSegmentTime = (currentTime: number) => {
    setOverlayState(prev => ({ ...prev, currentTime }))
  }

  const closeVideoOverlay = () => {
    setOverlayState(prev => ({ ...prev, isVisible: false }))
  }

  const value: PlayerScrubContextType = {
    seekToTime,
    seekToProgress,
    loadSegmentVideo,
    updateSegmentTime,
    closeVideoOverlay,
    overlayState,
    isAvailable: true,
  }

  return (
    <PlayerScrubContext.Provider value={value}>
      {children}
    </PlayerScrubContext.Provider>
  )
}
