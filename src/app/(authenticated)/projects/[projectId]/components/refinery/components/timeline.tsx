"use client"

import { type FC, useCallback, useRef } from "react"
import { useDrop } from "react-dnd"
import type { Asset } from "@/types/asset"
import { Clip } from '../types/clip'
import { DRAG_TYPE_LIBRARY_ITEM, DRAG_TYPE_TIMELINE_CLIP } from '../types/dnd-types'
import TimelineClip from './timeline-clip'

interface TimelineProps {
  clips: Clip[]
  setClips: (newClips: Clip[]) => void
  assets: Asset[]
}

const Timeline: FC<TimelineProps> = ({ clips, setClips, assets }) => {

  const moveClip = useCallback(
    (dragIndex: number, hoverIndex: number) => {
      const updated = [...clips]
      const [removed] = updated.splice(dragIndex, 1)
      updated.splice(hoverIndex, 0, removed)
      setClips(updated)
    },
    [clips, setClips],
  )

  const updateClipTimes = useCallback(
    (clipId: string, newStart: number, newEnd: number) => {
      const updated = clips.map((c) => (c.id === clipId ? { ...c, start: newStart, end: newEnd } : c))
      setClips(updated)
    },
    [clips, setClips],
  )

  const dropRef = useRef<HTMLDivElement>(null)
  const [{ isOver }, drop] = useDrop({
    accept: [DRAG_TYPE_LIBRARY_ITEM, DRAG_TYPE_TIMELINE_CLIP],
    drop: (item: { assetId: number; durationSec: number }, monitor) => {
      if (!monitor.didDrop()) {
        if (monitor.getItemType() === DRAG_TYPE_LIBRARY_ITEM) {
          const newClipId = "clip-" + Math.floor(Math.random() * 1000000)
          const defaultDuration = item.durationSec < 10 ? item.durationSec : 10

          const newClip: Clip = {
            id: newClipId,
            assetId: item.assetId,
            start: 0,
            end: defaultDuration,
          }
          setClips([...clips, newClip])
        }
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  })

  drop(dropRef)

  return (
    <div className="h-full flex flex-col bg-neutral-900 border-t border-neutral-500 p-2">
      {/* Timeline ruler */}
      <div className="h-8 border-b border-neutral-800 flex items-center px-4 text-xs text-neutral-400">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="flex-1 flex items-center">
            {i === 0 ? "00:00" : `00:${(i * 10).toString().padStart(2, "0")}`}
          </div>
        ))}
      </div>

      {/* Clips area */}
      <div ref={dropRef} className="flex-1 relative p-4" style={{ minHeight: "100px" }}>
        {isOver && <div className="absolute inset-0 bg-neutral-800/50 pointer-events-none" />}

        <div className="flex flex-row gap-2">
          {clips.map((clip, index) => (
            <TimelineClip
              key={clip.id + index}
              index={index}
              clip={clip}
              moveClip={moveClip}
              updateClipTimes={updateClipTimes}
              assets={assets}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

export default Timeline

