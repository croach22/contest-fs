import React, { FC, useCallback } from 'react';
import { useDrop } from 'react-dnd';
import TimelineClip from './TimelineClip';
import { Asset } from '@/types/asset';
import { Clip } from '../types/clip';
import { DRAG_TYPE_LIBRARY_ITEM, DRAG_TYPE_TIMELINE_CLIP } from '../types/dnd-types';

interface TimelineProps {
  clips: Clip[];
  setClips: (newClips: Clip[]) => void;
  assets: Asset[];
}

const Timeline: FC<TimelineProps> = ({ clips, setClips, assets }) => {
  const moveClip = useCallback(
    (dragIndex: number, hoverIndex: number) => {
      // reorder
      const updated = [...clips];
      const [removed] = updated.splice(dragIndex, 1);
      updated.splice(hoverIndex, 0, removed);
      setClips(updated);
    },
    [clips, setClips]
  );

  const updateClipTimes = useCallback(
    (clipId: string, newStart: number, newEnd: number) => {
      const updated = clips.map((c) =>
        c.id === clipId ? { ...c, start: newStart, end: newEnd } : c
      );
      setClips(updated);
    },
    [clips, setClips]
  );

  // The timeline as a drop target
  const [{ isOver }, dropRef] = useDrop({
    accept: [DRAG_TYPE_LIBRARY_ITEM, DRAG_TYPE_TIMELINE_CLIP],
    drop: (item: { assetId: number, durationSec: number }, monitor) => {
      if (!monitor.didDrop()) {
        // We only handle the drop if it hasn't been handled yet
        if (monitor.getItemType() === DRAG_TYPE_LIBRARY_ITEM) {
          // A new clip from the library
          // Create a new ID, e.g. "clip" + random
          const newClipId = 'clip-' + Math.floor(Math.random() * 1000000);
          // Default to 0->(some length). Let's default to full length or 10s
          const defaultDuration = item.durationSec < 10 ? item.durationSec : 10;

          const newClip: Clip = {
            id: newClipId,
            assetId: item.assetId,
            start: 0,
            end: defaultDuration,
          };
          setClips([...clips, newClip]);
        }
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  return (
    <div
      ref={dropRef as unknown as React.RefObject<HTMLDivElement>}
      className="p-4 border-t border-gray-300 relative"
      style={{ minHeight: '150px' }}
    >
      <h3 className="text-lg font-semibold mb-2">Timeline</h3>
      {isOver && (
        <div className="absolute inset-0 bg-blue-50 opacity-50 pointer-events-none" />
      )}

      <div className="flex flex-row gap-2">
        {clips.map((clip, index) => (
          <TimelineClip
            key={clip.id}
            index={index}
            clip={clip}
            moveClip={moveClip}
            updateClipTimes={updateClipTimes}
            assets={assets}
          />
        ))}
      </div>
    </div>
  );
};

export default Timeline;
