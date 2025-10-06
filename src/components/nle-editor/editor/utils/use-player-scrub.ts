import { PlayerRef } from "@remotion/player"
import { useCallback } from "react"

export const usePlayerScrub = ({
  playerRef,
  fps,
  totalDurationInSeconds,
}: {
  playerRef: React.RefObject<PlayerRef | null>
  fps: number
  totalDurationInSeconds: number
}) => {
  const seekToTime = useCallback(
    (timeInSeconds: number) => {
      if (!playerRef.current) return
      
      // Convert time to frame number
      const frame = Math.floor(timeInSeconds * fps)
      const maxFrame = Math.floor(totalDurationInSeconds * fps)
      
      // Clamp frame to valid range
      const clampedFrame = Math.max(0, Math.min(frame, maxFrame))
      
      playerRef.current.seekTo(clampedFrame)
    },
    [playerRef, fps, totalDurationInSeconds]
  )

  const seekToProgress = useCallback(
    (progress: number) => {
      // Progress is 0-1, convert to time
      const timeInSeconds = progress * totalDurationInSeconds
      seekToTime(timeInSeconds)
    },
    [seekToTime, totalDurationInSeconds]
  )

  const loadSegmentVideo = useCallback(
    (videoUrl: string, startTime: number, endTime: number, currentTime: number) => {
      console.log('Loading segment video:', {
        videoUrl,
        startTime,
        endTime,
        currentTime,
        segmentDuration: endTime - startTime,
        relativeTime: currentTime - startTime
      })
      
      // For now, just log - we'll implement the actual video loading next
      // This would involve creating a video element and showing it over the player
    },
    []
  )

  return {
    seekToTime,
    seekToProgress,
    loadSegmentVideo,
  }
}
