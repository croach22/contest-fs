import React, { useContext } from "react"
import { PlayerRef } from "@remotion/player"
import { PlayerScrubProvider } from "./context/player-scrub-context"

interface PlayerScrubWrapperProps {
  children: React.ReactNode
  playerRef: React.RefObject<PlayerRef | null>
}

// Import the contexts directly to avoid hook errors
import { FpsContext, TimelineContext, DimensionsContext } from "./context-provider"

export const PlayerScrubWrapper: React.FC<PlayerScrubWrapperProps> = ({
  children,
  playerRef,
}) => {
  // Use useContext directly with null checks to avoid hook errors
  const fpsContext = useContext(FpsContext)
  const timelineContext = useContext(TimelineContext)
  const dimensionsContext = useContext(DimensionsContext)
  
  // If contexts aren't available, render children without scrub functionality
  if (!fpsContext || !timelineContext || !dimensionsContext) {
    return <>{children}</>
  }
  
  const { fps } = fpsContext
  const { durationInFrames } = timelineContext
  const { compositionWidth, compositionHeight } = dimensionsContext
  const totalDurationInSeconds = durationInFrames / fps

  return (
    <PlayerScrubProvider
      playerRef={playerRef}
      fps={fps}
      totalDurationInSeconds={totalDurationInSeconds}
      compositionWidth={compositionWidth}
      compositionHeight={compositionHeight}
    >
      {children}
    </PlayerScrubProvider>
  )
}
