import { PlayerRef } from "@remotion/player"
import React, { createContext, useContext } from "react"
import { usePlayerScrub } from "../utils/use-player-scrub"

interface PlayerScrubContextType {
  seekToTime: (timeInSeconds: number) => void
  seekToProgress: (progress: number) => void
  isAvailable: boolean
}

const PlayerScrubContext = createContext<PlayerScrubContextType | null>(null)

export const usePlayerScrubContext = () => {
  const context = useContext(PlayerScrubContext)
  return context || {
    seekToTime: () => {},
    seekToProgress: () => {},
    isAvailable: false,
  }
}

interface PlayerScrubProviderProps {
  children: React.ReactNode
  playerRef: React.RefObject<PlayerRef | null>
  fps: number
  totalDurationInSeconds: number
}

export const PlayerScrubProvider: React.FC<PlayerScrubProviderProps> = ({
  children,
  playerRef,
  fps,
  totalDurationInSeconds,
}) => {
  const { seekToTime, seekToProgress } = usePlayerScrub({
    playerRef,
    fps,
    totalDurationInSeconds,
  })

  const value: PlayerScrubContextType = {
    seekToTime,
    seekToProgress,
    isAvailable: true,
  }

  return (
    <PlayerScrubContext.Provider value={value}>
      {children}
    </PlayerScrubContext.Provider>
  )
}
