import React, { useMemo } from "react"
import { useSpriteSheets } from "@/hooks/use-sprites"
import { sheetForTime } from "@/utils/trickplay"

interface VideoOverlayProps {
  trickplayUrl: string | null
  currentTime: number
  isVisible: boolean
}

export const VideoOverlay: React.FC<VideoOverlayProps> = ({
  trickplayUrl,
  currentTime,
  isVisible,
}) => {
  // Load sprite sheets for the trickplay URL
  const { data: sheets } = useSpriteSheets(trickplayUrl || "")

  // Calculate sprite background style for the current time
  const spriteStyle = useMemo(() => {
    if (!sheets || !trickplayUrl) return {}

    const { sheet, idx } = sheetForTime(currentTime, sheets)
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
      width: "100%",
    }
  }, [sheets, trickplayUrl, currentTime])

  // Overlay styling to match RemotionPlayer
  const overlayStyle = useMemo(() => {
    return {
      position: "absolute" as const,
      top: 0,
      left: 0,
      width: "100%",
      height: "100%",
      overflow: "visible" as const,
      backgroundColor: "black",
      zIndex: 100,
    }
  }, [])

  if (!isVisible || !trickplayUrl) {
    return null
  }

  return (
    <div style={overlayStyle}>
      <div className="relative w-full h-full">
        {!sheets ? (
          <div className="flex items-center justify-center h-full text-white">
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
              <span>Loading preview...</span>
            </div>
          </div>
        ) : (
          <div
            className="w-full h-full"
            style={spriteStyle}
          />
        )}
      </div>
    </div>
  )
}
