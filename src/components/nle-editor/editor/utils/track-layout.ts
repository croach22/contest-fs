import { TIMELINE_TRACKS_TOP_PADDING } from "../constants";
import { EditorStarterItem } from "../items/item-type";
import { getTrackHeight, TRACK_DIVIDER_HEIGHT } from "../state/items";
import { TrackType } from "../state/types";

export const getGhostTrackHeight = ({
  tracks,
  items,
}: {
  tracks: TrackType[];
  items: Record<string, EditorStarterItem>;
}) => {
  if (tracks.length !== 1) {
    return 0;
  }

  const mainHeight = getTrackHeight({ track: tracks[0], items });
  const minHeight = getTrackHeight({
    track: { ...tracks[0], items: [] },
    items,
  });
  return Math.max(Math.round(mainHeight / 3), minHeight);
};

export const getGhostTrackSpacer = ({
  tracks,
  items,
}: {
  tracks: TrackType[];
  items: Record<string, EditorStarterItem>;
}) => {
  const ghostHeight = getGhostTrackHeight({ tracks, items });
  if (ghostHeight <= 0) {
    return 0;
  }

  return ghostHeight + TRACK_DIVIDER_HEIGHT;
};

export const getTimelineTracksStartOffset = ({
  tracks,
  items,
}: {
  tracks: TrackType[];
  items: Record<string, EditorStarterItem>;
}) => {
  return TIMELINE_TRACKS_TOP_PADDING + getGhostTrackSpacer({ tracks, items });
};
