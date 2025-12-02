import { changeItem } from "../state/actions/change-item";
import { EditorState, TrackType } from "../state/types";

export const getMainTrackIndex = (tracks: TrackType[]): number => {
  if (!tracks.length) {
    return 0;
  }
  return tracks.length - 1;
};

const sortTracksByFrom = (state: EditorState): EditorState => {
  const { tracks, items } = state.undoableState;
  const sortedTracks: TrackType[] = tracks.map((track) => ({
    ...track,
    items: [...track.items].sort((a, b) => items[a].from - items[b].from),
  }));

  return {
    ...state,
    undoableState: {
      ...state.undoableState,
      tracks: sortedTracks,
    },
  };
};

const ensureNoTrackCollisions = (state: EditorState): EditorState => {
  let changed = false;
  const updatedItems = { ...state.undoableState.items };
  const updatedTracks: TrackType[] = state.undoableState.tracks.map((track) => {
    const sortedIds = [...track.items].sort(
      (a, b) => updatedItems[a].from - updatedItems[b].from,
    );
    let cursor = 0;

    for (const id of sortedIds) {
      const item = updatedItems[id];
      if (!item) {
        continue;
      }

      const desiredFrom = Math.max(item.from, cursor);
      if (desiredFrom !== item.from) {
        changed = true;
        updatedItems[id] = {
          ...item,
          from: desiredFrom,
        };
      }
      cursor = desiredFrom + item.durationInFrames;
    }

    // Re-sort after potential shifts
    const resorted = [...sortedIds].sort(
      (a, b) => updatedItems[a].from - updatedItems[b].from,
    );

    return {
      ...track,
      items: resorted,
    };
  });

  if (!changed) {
    return state;
  }

  return {
    ...state,
    undoableState: {
      ...state.undoableState,
      items: updatedItems,
      tracks: updatedTracks,
    },
  };
};

const shiftItemsTouchingFrame = ({
  state,
  frame,
  delta,
  skipItemIds = new Set<string>(),
}: {
  state: EditorState;
  frame: number;
  delta: number;
  skipItemIds?: Set<string>;
}): EditorState => {
  if (delta === 0) {
    return state;
  }

  let nextState = state;

  for (const track of nextState.undoableState.tracks) {
    for (const itemId of track.items) {
      if (skipItemIds.has(itemId)) {
        continue;
      }

      const item = nextState.undoableState.items[itemId];
      // Shift items that start at or after the edited item's end.
      if (!item || item.from < frame) {
        continue;
      }

      nextState = changeItem(nextState, itemId, (prev) => ({
        ...prev,
        from: Math.max(0, prev.from + delta),
      }));
    }
  }

  return sortTracksByFrom(nextState);
};

const syncLinkedItemsWithSameBounds = ({
  state,
  previousItemStart,
  startDelta,
  editedItemId,
  skipItemIds,
}: {
  state: EditorState;
  previousItemStart: number;
  startDelta: number;
  editedItemId: string;
  skipItemIds: Set<string>;
}): { state: EditorState; linkedIds: string[] } => {
  let nextState = state;
  const linkedIds: string[] = [];

  for (const [id, item] of Object.entries(nextState.undoableState.items)) {
    if (
      id === editedItemId ||
      skipItemIds.has(id) ||
      item.from !== previousItemStart
    ) {
      continue;
    }

    linkedIds.push(id);
    nextState = changeItem(nextState, id, (prev) => ({
      ...prev,
      from: Math.max(0, prev.from + startDelta),
    }));
  }

  return { state: sortTracksByFrom(nextState), linkedIds };
};

export const applyMagneticChangeForPrimaryClip = ({
  state,
  previousItem,
  updatedItem,
  trackIndex,
  primaryTrackIndex,
  skipItemIds = new Set<string>(),
  shouldShiftFollowers = true,
}: {
  state: EditorState;
  previousItem: { from: number; durationInFrames: number; id: string };
  updatedItem: { from: number; durationInFrames: number; id: string };
  trackIndex: number;
  primaryTrackIndex?: number;
  skipItemIds?: Set<string>;
  shouldShiftFollowers?: boolean;
}): EditorState => {
  const resolvedPrimaryTrackIndex =
    typeof primaryTrackIndex === "number"
      ? primaryTrackIndex
      : getMainTrackIndex(state.undoableState.tracks);

  if (trackIndex !== resolvedPrimaryTrackIndex) {
    return state;
  }

  const startDelta = updatedItem.from - previousItem.from;

  skipItemIds.add(updatedItem.id);

  let nextState = state;

  const { state: withLinked, linkedIds } = syncLinkedItemsWithSameBounds({
    state: nextState,
    previousItemStart: previousItem.from,
    startDelta,
    editedItemId: updatedItem.id,
    skipItemIds,
  });

  nextState = withLinked;

  linkedIds.forEach((id) => skipItemIds.add(id));

  const previousEnd = previousItem.from + previousItem.durationInFrames;
  const newEnd = updatedItem.from + updatedItem.durationInFrames;
  const endDelta = newEnd - previousEnd;

  // If start moves to the right, trim overlapping items on other tracks so they don't start before the main clip.
  if (shouldShiftFollowers && startDelta > 0) {
    for (const track of nextState.undoableState.tracks) {
      for (const id of track.items) {
        if (skipItemIds.has(id)) {
          continue;
        }
        const item = nextState.undoableState.items[id];
        if (!item) {
          continue;
        }
        const itemEnd = item.from + item.durationInFrames;
        if (item.from < updatedItem.from && itemEnd > updatedItem.from) {
          const newDuration = Math.max(1, itemEnd - updatedItem.from);
          nextState = changeItem(nextState, id, (prev) => ({
            ...prev,
            from: updatedItem.from,
            durationInFrames: newDuration,
          }));
        }
      }
    }
  }

  if (shouldShiftFollowers && endDelta !== 0) {
    nextState = shiftItemsTouchingFrame({
      state: nextState,
      frame: previousEnd,
      delta: endDelta,
      skipItemIds,
    });
  } else {
    nextState = sortTracksByFrom(nextState);
  }

  return ensureNoTrackCollisions(nextState);
};

export const ripplePrimaryTrack = ({
  state,
  primaryTrackIndex,
}: {
  state: EditorState;
  primaryTrackIndex?: number;
}): EditorState => {
  const resolvedPrimaryTrackIndex =
    typeof primaryTrackIndex === "number"
      ? primaryTrackIndex
      : getMainTrackIndex(state.undoableState.tracks);

  const primaryTrack =
    state.undoableState.tracks[resolvedPrimaryTrackIndex] ?? null;

  if (!primaryTrack) {
    return state;
  }

  const sortedIds = [...primaryTrack.items].sort((a, b) => {
    const items = state.undoableState.items;
    return (items[a]?.from ?? 0) - (items[b]?.from ?? 0);
  });

  let workingState = state;
  let cursor = 0;

  for (const itemId of sortedIds) {
    const currentItem = workingState.undoableState.items[itemId];
    if (!currentItem) {
      continue;
    }

    if (currentItem.from <= cursor) {
      cursor = currentItem.from + currentItem.durationInFrames;
      continue;
    }

    const previousItem = { ...currentItem };
    const updatedItem = { ...currentItem, from: cursor };

    workingState = applyMagneticChangeForPrimaryClip({
      state: workingState,
      previousItem,
      updatedItem,
      trackIndex: resolvedPrimaryTrackIndex,
      primaryTrackIndex: resolvedPrimaryTrackIndex,
    });

    const latest = workingState.undoableState.items[itemId];
    cursor =
      (latest?.from ?? updatedItem.from) +
      (latest?.durationInFrames ?? updatedItem.durationInFrames);
  }

  return ensureNoTrackCollisions(sortTracksByFrom(workingState));
};

export const applyMagneticReorder = ({
  previousState,
  nextState,
  primaryTrackIndex,
}: {
  previousState: EditorState;
  nextState: EditorState;
  primaryTrackIndex?: number;
}): EditorState => {
  const resolvedPrimaryTrackIndex =
    typeof primaryTrackIndex === "number"
      ? primaryTrackIndex
      : getMainTrackIndex(previousState.undoableState.tracks);
  let workingState = sortTracksByFrom(nextState);

  const primaryTrack =
    workingState.undoableState.tracks[resolvedPrimaryTrackIndex] ?? null;

  if (!primaryTrack) {
    return workingState;
  }

  for (const itemId of primaryTrack.items) {
    const previousItem = previousState.undoableState.items[itemId];
    const currentItem = workingState.undoableState.items[itemId];

    if (!previousItem || !currentItem) {
      continue;
    }

    if (
      previousItem.from === currentItem.from &&
      previousItem.durationInFrames === currentItem.durationInFrames
    ) {
      continue;
    }

    workingState = applyMagneticChangeForPrimaryClip({
      state: workingState,
      previousItem,
      updatedItem: currentItem,
      trackIndex: resolvedPrimaryTrackIndex,
      primaryTrackIndex: resolvedPrimaryTrackIndex,
      shouldShiftFollowers: false,
    });
  }

  return ripplePrimaryTrack({
    state: ensureNoTrackCollisions(sortTracksByFrom(workingState)),
    primaryTrackIndex: resolvedPrimaryTrackIndex,
  });
};
