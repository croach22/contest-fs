import React, { useCallback, useMemo, useContext } from "react"
import { useSpriteSheets } from "@/hooks/use-sprites"
import { sheetForTime } from "@/utils/trickplay"
import { PreviewSizeContext } from "../preview-size"
import { CanvasTransformationContext } from "../utils/canvas-transformation-context"

interface VideoOverlayProps {
  trickplayUrl: string | null
  startTime: number
  endTime: number
  currentTime: number
  isVisible: boolean
  compositionWidth: number
  compositionHeight: number
  onClose?: () => void
}

export const VideoOverlay: React.FC<VideoOverlayProps> = ({
  trickplayUrl,
  startTime,
  endTime,
  currentTime,
  isVisible,
  compositionWidth,
  compositionHeight,
  onClose,
}) => {
  // Get canvas transformation and preview size contexts
  const canvasTransformation = useContext(CanvasTransformationContext)
  const { size: previewSize } = useContext(PreviewSizeContext)
  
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

  // Match RemotionPlayer styling exactly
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

  const handleClose = useCallback(() => {
    onClose?.()
  }, [onClose])

  if (!isVisible || !trickplayUrl) {
    return null
  }

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={overlayStyle}
    >
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-2 right-2 text-white hover:text-gray-300 z-10 bg-black/70 rounded-full p-1"
          aria-label="Close video overlay"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>

        {/* Sprite-based video preview */}
        <div className="relative w-full h-full flex items-center justify-center">
        {!sheets ? (
          <div className="text-white text-center">
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
              <span>Loading preview...</span>
            </div>
          </div>
        ) : (
          <>
            {/* Sprite background */}
            <div
              className="w-full h-full bg-black rounded-lg"
              style={spriteStyle}
            />

            {/* Video info overlay */}
            <div className="absolute bottom-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
              <div>Segment: {startTime.toFixed(1)}s - {endTime.toFixed(1)}s</div>
              <div>Current: {currentTime.toFixed(1)}s</div>
            </div>

            {/* Progress indicator */}
            <div className="absolute bottom-2 right-2 bg-black/70 text-white px-2 py-1 rounded text-xs">
              <div className="flex items-center space-x-2">
                <div className="w-16 h-1 bg-gray-600 rounded">
                  <div
                    className="h-full bg-sky-400 rounded transition-all duration-75"
                    style={{
                      width: `${((currentTime - startTime) / (endTime - startTime)) * 100}%`,
                    }}
                  />
                </div>
                <span className="text-xs">
                  {Math.round(((currentTime - startTime) / (endTime - startTime)) * 100)}%
                </span>
              </div>
            </div>
          </>
        )}
        </div>
    </div>
  )
}
