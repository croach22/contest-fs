import React, { FC, useState } from 'react';
import { useDrag } from 'react-dnd';
import { Asset } from '@/types/asset';
import {
  DRAG_TYPE_LIBRARY_ITEM
} from '../types/dnd-types';
import { Clip } from '../types/clip';

interface VideoLibraryProps {
  videos: Asset[];            // The user's main library
  suggestedClips: Clip[]; // The "AI recommended" or "outline recommended" clips
}

/**
 * A library component with two tabs:
 * 1) "My Library" - user assets
 * 2) "Suggested Clips" - partial clips with start/end
 */
const VideoLibrary: FC<VideoLibraryProps> = ({ videos, suggestedClips }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [tab, setTab] = useState<'library' | 'suggested'>('library');

  // Filter main library
  const filteredVideos = videos.filter((v) =>
    v.filename.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Render different content based on tab
  const renderContent = () => {
    if (tab === 'library') {
      return (
        <div className="grid grid-cols-2 gap-2">
          {filteredVideos.map((video) => (
            <LibraryItem key={video.id} video={video} />
          ))}
        </div>
      );
    } else {
      // Render suggested clips
      if (!suggestedClips || suggestedClips.length === 0) {
        return <p className="text-sm text-gray-500">No suggested clips yet</p>;
      }
      return (
        <div className="space-y-2">
          {suggestedClips.map((clip) => (
            <SuggestedClipItem key={clip.id} clip={clip} />
          ))}
        </div>
      );
    }
  };

  return (
    <div className="p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold">Video Library</h3>
        <div>
          <button
            className={`px-2 py-1 mr-2 rounded ${
              tab === 'library' ? 'bg-neutral-500 text-white' : 'bg-neutral-200 text-neutral-500'
            }`}
            onClick={() => setTab('library')}
          >
            My Library
          </button>
          <button
            className={`px-2 py-1 rounded ${
              tab === 'suggested' ? 'bg-neutral-500 text-white' : 'bg-neutral-200 text-neutral-500'
            }`}
            onClick={() => setTab('suggested')}
          >
            Suggested
          </button>
        </div>
      </div>

      {/* Search bar (only relevant for library) */}
      {tab === 'library' && (
        <input
          type="text"
          placeholder="What are you looking for?"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full mb-3 p-2 border border-neutral-300 bg-transparent rounded"
        />
      )}

      {/* Content area */}
      <div className="overflow-y-auto flex-1">{renderContent()}</div>
    </div>
  );
};

export default VideoLibrary;

/** 
 * "My Library" item - the entire asset is used when dropped on the timeline
 */
const LibraryItem: FC<{
  video: Asset;
}> = ({ video }) => {
  const durationMs = video?.variants?.p1080?.duration_in_ms ?? 0;
  const durationSec = durationMs / 1000;

  // Create a DRAG SOURCE
  const [{ isDragging }, dragRef] = useDrag({
    type: DRAG_TYPE_LIBRARY_ITEM,
    item: {
      assetId: video.id,
      // entire clip
      startSec: 0,
      endSec: durationSec,
      durationSec,
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const opacity = isDragging ? 0.5 : 1;

  return (
    <div
      ref={dragRef as unknown as React.RefObject<HTMLDivElement>}
      className="border border-neutral-200 rounded p-2 cursor-pointer hover:bg-gray-50 text-center"
      style={{ opacity }}
    >
      <img
        src={video?.variants?.p1080?.thumbnail_url}
        alt={video.display_name ?? ''}
        className="w-full h-auto mb-1"
      />
      <div className="text-sm font-medium">{video.display_name}</div>
      <div className="text-xs text-gray-500">{durationSec.toFixed(1)}s</div>
    </div>
  );
};

/**
 * "Suggested" partial clip item
 * When dragged onto timeline, we only use [startSec, endSec] from that asset
 */
const SuggestedClipItem: FC<{ clip: Clip }> = ({ clip }) => {
  const durationSec = clip.end - clip.start;
  const label = `Clip ${clip.id}`;

  const [{ isDragging }, dragRef] = useDrag({
    type: DRAG_TYPE_LIBRARY_ITEM,
    item: {
      assetId: clip.assetId,
      startSec: clip.start,
      endSec: clip.end,
      durationSec,
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const opacity = isDragging ? 0.5 : 1;

  return (
    <div
      ref={dragRef as unknown as React.RefObject<HTMLDivElement>}
      className="border border-neutral-300 bg-neutral-800 rounded p-2 cursor-pointer"
      style={{ opacity }}
    >
      <div className="font-semibold">{label}</div>
      <div className="text-xs text-gray-500">
        {clip.start.toFixed(1)}s → {clip.end.toFixed(1)}s
      </div>
    </div>
  );
};
