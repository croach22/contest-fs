import { TrackType } from "../state/types";

export const removeEmptyTracks = (tracks: TrackType[]): TrackType[] => {
  if (tracks.length === 0) {
    return tracks;
  }

  // Keep the last track as the main layer, even if empty.
  const lastIndex = tracks.length - 1;
  return tracks.filter(
    (track, idx) => track.items.length > 0 || idx === lastIndex,
  );
};
