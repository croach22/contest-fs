import React from "react"
import { PlayerRef } from "@remotion/player"
import { PlayerScrubProvider } from "../context/player-scrub-context"
import StoryboardScrubber from "@/components/storyboard-scrubber"
import type { Asset } from "@/types/asset"

interface StoryboardPanelProps {
  assets: Asset[]
  playerRef: React.RefObject<PlayerRef | null>
  fps: number
  totalDurationInSeconds: number
  className?: string
}

export default function StoryboardPanel({
  assets,
  playerRef,
  fps,
  totalDurationInSeconds,
  className,
}: StoryboardPanelProps) {
  return (
    <PlayerScrubProvider
      playerRef={playerRef}
      fps={fps}
      totalDurationInSeconds={totalDurationInSeconds}
    >
      <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4 ${className}`}>
        {assets.map((asset) => (
          <div key={asset.id} className="aspect-video">
            <StoryboardScrubber
              asset={asset}
              className="w-full h-full rounded-lg overflow-hidden shadow-lg"
              onHoverTimeChange={(time) => {
                console.log(`Hovering at ${time.toFixed(2)}s on ${asset.filename}`)
              }}
            >
              {/* Optional overlay content */}
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2">
                <p className="text-white text-sm font-medium truncate">
                  {asset.display_name || asset.filename}
                </p>
              </div>
            </StoryboardScrubber>
          </div>
        ))}
      </div>
    </PlayerScrubProvider>
  )
}
