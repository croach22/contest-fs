import type React from "react"
import { useRef } from "react"
import { useDrag, useDrop } from "react-dnd"
import type { Asset } from "@/types/asset"
import { Clip } from '../types/clip'
import { DRAG_TYPE_TIMELINE_CLIP } from '../types/dnd-types'

interface TimelineClipProps {
  clip: Clip
  index: number
  moveClip: (dragIndex: number, hoverIndex: number) => void
  updateClipTimes: (clipId: string, newStart: number, newEnd: number) => void
  assets: Asset[]
}

const PX_PER_SECOND = 10

const TimelineClip: React.FC<TimelineClipProps> = ({ clip, index, moveClip, updateClipTimes, assets }) => {
  const ref = useRef<HTMLDivElement>(null)

  const [{ isDragging }, drag] = useDrag({
    type: DRAG_TYPE_TIMELINE_CLIP,
    item: { index },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  })

  const [, drop] = useDrop({
    accept: DRAG_TYPE_TIMELINE_CLIP,
    hover: (item: { index: number }) => {
      if (item.index !== index) {
        moveClip(item.index, index)
        item.index = index
      }
    },
  })

  drag(drop(ref))

  const opacity = isDragging ? 0.4 : 1

  const asset = assets.find((a) => a.id === clip.assetId)
  const totalDurationSec = (asset?.variants?.p1080?.duration_in_ms ?? 0) / 1000

  const clipDuration = clip.end - clip.start
  const widthPx = clipDuration * PX_PER_SECOND

  const handleLeftDrag = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const startX = e.clientX
    const initialStart = clip.start

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaPx = moveEvent.clientX - startX
      const deltaSec = deltaPx / PX_PER_SECOND
      let newStart = initialStart + deltaSec
      if (newStart < 0) newStart = 0
      if (newStart > clip.end - 0.1) newStart = clip.end - 0.1
      updateClipTimes(clip.id, newStart, clip.end)
    }

    const onMouseUp = () => {
      document.removeEventListener("mousemove", onMouseMove)
      document.removeEventListener("mouseup", onMouseUp)
    }

    document.addEventListener("mousemove", onMouseMove)
    document.addEventListener("mouseup", onMouseUp)
  }

  const handleRightDrag = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const startX = e.clientX
    const initialEnd = clip.end

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaPx = moveEvent.clientX - startX
      const deltaSec = deltaPx / PX_PER_SECOND
      let newEnd = initialEnd + deltaSec
      if (newEnd > totalDurationSec) newEnd = totalDurationSec
      if (newEnd < clip.start + 0.1) newEnd = clip.start + 0.1
      updateClipTimes(clip.id, clip.start, newEnd)
    }

    const onMouseUp = () => {
      document.removeEventListener("mousemove", onMouseMove)
      document.removeEventListener("mouseup", onMouseUp)
    }

    document.addEventListener("mousemove", onMouseMove)
    document.addEventListener("mouseup", onMouseUp)
  }

  return (
    <div
      ref={ref}
      className="relative border border-neutral-700 bg-neutral-800 text-sm rounded-sm"
      style={{
        width: `${widthPx}px`,
        opacity,
        cursor: "move",
      }}
    >
      <div className="p-2">
        <div className="font-medium text-neutral-200">{asset?.display_name}</div>
        <div className="text-xs text-neutral-400">
          {clip.start.toFixed(1)}s - {clip.end.toFixed(1)}s
        </div>
      </div>

      <div
        className="absolute left-0 top-0 bottom-0 w-1 bg-neutral-600 cursor-col-resize hover:bg-blue-500"
        onMouseDown={handleLeftDrag}
      />
      <div
        className="absolute right-0 top-0 bottom-0 w-1 bg-neutral-600 cursor-col-resize hover:bg-blue-500"
        onMouseDown={handleRightDrag}
      />
    </div>
  )
}

export default TimelineClip

