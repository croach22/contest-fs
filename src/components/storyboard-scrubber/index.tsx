import React, { useCallback, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { usePlayerScrubContext } from "@/components/nle-editor/editor/context/player-scrub-context"
import { useSpriteSheets } from "@/hooks/use-sprites"
import { sheetForTime } from "@/utils/trickplay"
import type { Asset } from "@/types/asset"

interface StoryboardScrubberProps {
  asset: Asset
  className?: string
  style?: React.CSSProperties
  onHoverTimeChange?: (timeInSeconds: number) => void
  controlMainPlayer?: boolean
  children?: React.ReactNode
}

export default function StoryboardScrubber({
  asset,
  className,
  style,
  onHoverTimeChange,
  controlMainPlayer = true,
  children,
}: StoryboardScrubberProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [hover, setHover] = useState(false)
  const [cursorPct, setCursorPct] = useState(0)
  
  const { seekToTime, isAvailable } = usePlayerScrubContext()
  
  // Get sprite sheets for scrubbing
  const { data: sheets } = useSpriteSheets(
    asset.variants?.hls?.trickplay?.video_url
  )
  
  const totalSec = (asset.video_duration_ms || 0) / 1000

  const bgStyle = useCallback(
    (time: number) => {
      if (!sheets) return {}
      
      const { sheet, idx } = sheetForTime(time, sheets)
      const col = idx % sheet.cols
      const row = Math.floor(idx / sheet.cols)
      const stepX = 100 / (sheet.cols - 1)
      const stepY = 100 / (sheet.rows - 1)

      return {
        backgroundImage: `url("${sheet.url}")`,
        backgroundSize: `${sheet.cols * 100}% ${sheet.rows * 100}%`,
        backgroundPosition: `${col * stepX}% ${row * stepY}%`,
        backgroundRepeat: "no-repeat" as const,
        height: "100%",
      }
    },
    [sheets]
  )

  const onMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!containerRef.current || !sheets) return
      
      const rect = containerRef.current.getBoundingClientRect()
      const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
      const timeInSeconds = pct * totalSec
      
      setCursorPct(pct)
      
      // Call optional callback
      onHoverTimeChange?.(timeInSeconds)
      
      // Control main player if enabled and available
      if (controlMainPlayer && isAvailable) {
        seekToTime(timeInSeconds)
      }
    },
    [sheets, totalSec, onHoverTimeChange, controlMainPlayer, isAvailable, seekToTime]
  )

  const onEnter = useCallback(() => {
    setHover(true)
  }, [])

  const onLeave = useCallback(() => {
    setHover(false)
    setCursorPct(0)
  }, [])

  return (
    <div
      ref={containerRef}
      className={cn("relative cursor-pointer", className)}
      style={style}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onPointerMove={onMove}
    >
      {/* Static thumbnail when not hovering */}
      {!hover && (
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{
            backgroundImage: `url("${asset.variants?.p1080?.thumbnail_url}")`,
          }}
        />
      )}

      {/* Sprite sheet scrubbing when hovering */}
      {hover && sheets && (
        <div
          className="absolute inset-0 transition-opacity duration-75"
          style={bgStyle(totalSec * cursorPct)}
        />
      )}

      {/* Hover scrub indicator line */}
      {hover && sheets && (
        <div
          className="absolute top-0 bottom-0 w-[2px] bg-sky-500 pointer-events-none z-10"
          style={{ left: `${cursorPct * 100}%` }}
        />
      )}

      {/* Optional children (overlays, controls, etc.) */}
      {children}
    </div>
  )
}
