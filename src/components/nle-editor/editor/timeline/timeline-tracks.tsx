import type { PlayerRef } from "@remotion/player";
import React from "react";
import { TimelineTrack } from "./timeline-track/timeline-track";
import { TimelineTrackAndLayout } from "./utils/drag/calculate-track-heights";

const TimelineTracksUnmemoized: React.FC<{
  tracks: TimelineTrackAndLayout[];
  visibleFrames: number;
  playerRef: React.RefObject<PlayerRef | null>;
}> = ({ tracks, visibleFrames, playerRef }) => {
  return tracks.map((trackAndLayout) => {
    return (
      <TimelineTrack
        key={trackAndLayout.track.id}
        track={trackAndLayout.track}
        visibleFrames={visibleFrames}
        top={trackAndLayout.top}
        height={trackAndLayout.height}
        playerRef={playerRef}
      />
    );
  });
};

export const TimelineTracks = React.memo(TimelineTracksUnmemoized);
