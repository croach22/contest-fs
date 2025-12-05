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

const getPrimaryTrack = (
  state: EditorState,
  primaryTrackIndex?: number,
): TrackType | null => {
  const resolvedPrimaryTrackIndex =
    typeof primaryTrackIndex === "number"
      ? primaryTrackIndex
      : getMainTrackIndex(state.undoableState.tracks);

  return state.undoableState.tracks[resolvedPrimaryTrackIndex] ?? null;
};

const getOverlappingPrimaryClips = ({
  primaryTrack,
  items,
  target,
}: {
  primaryTrack: TrackType;
  items: EditorState["undoableState"]["items"];
  target: { from: number; durationInFrames: number; id: string };
}) => {
  const targetStart = target.from;
  const targetEnd = target.from + target.durationInFrames;

  return primaryTrack.items
    .map((id) => items[id])
    .filter((item): item is NonNullable<(typeof items)[keyof typeof items]> =>
      Boolean(item),
    )
    .filter((item) => {
      const start = item.from;
      const end = item.from + item.durationInFrames;
      return start < targetEnd && end > targetStart;
    })
    .sort((a, b) => a.from - b.from);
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

  const existingItem = state.undoableState.items[updatedItem.id];

  let nextState = state;

  // Ensure the edited item actually reflects the proposed change before
  // shifting linked or follower items. During ripple/reorder operations we
  // sometimes call this helper with an `updatedItem` that has not yet been
  // written to state.
  if (existingItem !== updatedItem) {
    nextState = changeItem(nextState, updatedItem.id, (prev) => ({
      ...prev,
      from: updatedItem.from,
      durationInFrames: updatedItem.durationInFrames,
    }));
  }

  const startDelta = updatedItem.from - previousItem.from;

  skipItemIds.add(updatedItem.id);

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
    const primaryTrack = getPrimaryTrack(nextState, primaryTrackIndex);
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
          if (primaryTrack) {
            const overlaps = getOverlappingPrimaryClips({
              primaryTrack,
              items: nextState.undoableState.items,
              target: item,
            });
            const isLeftBoundary =
              overlaps.length > 0 && overlaps[0].id === updatedItem.id;
            const layerStartsBeforeMain = item.from < previousItem.from;
            if (!isLeftBoundary) {
              continue;
            }
            if (layerStartsBeforeMain) {
              continue;
            }
          }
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

  const previousPrimaryTrack =
    previousState.undoableState.tracks[resolvedPrimaryTrackIndex] ?? null;

  const primaryTrack =
    workingState.undoableState.tracks[resolvedPrimaryTrackIndex] ?? null;

  if (!primaryTrack || !previousPrimaryTrack) {
    return workingState;
  }

  const previousOrderIndex = new Map<string, number>();
  [...previousPrimaryTrack.items]
    .sort((a, b) => {
      const items = previousState.undoableState.items;
      return (items[a]?.from ?? 0) - (items[b]?.from ?? 0);
    })
    .forEach((id, idx) => previousOrderIndex.set(id, idx));

  const currentOrderIndex = new Map<string, number>();
  [...primaryTrack.items]
    .sort((a, b) => {
      const items = workingState.undoableState.items;
      return (items[a]?.from ?? 0) - (items[b]?.from ?? 0);
    })
    .forEach((id, idx) => currentOrderIndex.set(id, idx));

  const changedPrimaryItemIds = new Set<string>();
  for (const itemId of primaryTrack.items) {
    const previousItem = previousState.undoableState.items[itemId];
    const currentItem = workingState.undoableState.items[itemId];

    if (
      previousItem &&
      currentItem &&
      (previousItem.from !== currentItem.from ||
        previousItem.durationInFrames !== currentItem.durationInFrames)
    ) {
      changedPrimaryItemIds.add(itemId);
    }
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

    const hasDurationChange =
      previousItem.durationInFrames !== currentItem.durationInFrames;
    const hasStartChange = previousItem.from !== currentItem.from;
    const wasReordered =
      previousOrderIndex.get(itemId) !== currentOrderIndex.get(itemId);
    // Allow ripple edits to move other layers when a single primary clip is repositioned.
    const shouldShiftFollowers =
      hasDurationChange ||
      (changedPrimaryItemIds.size === 1 && hasStartChange && !wasReordered);

    workingState = applyMagneticChangeForPrimaryClip({
      state: workingState,
      previousItem,
      updatedItem: currentItem,
      trackIndex: resolvedPrimaryTrackIndex,
      primaryTrackIndex: resolvedPrimaryTrackIndex,
      shouldShiftFollowers,
    });
  }

  return ripplePrimaryTrack({
    state: ensureNoTrackCollisions(sortTracksByFrom(workingState)),
    primaryTrackIndex: resolvedPrimaryTrackIndex,
  });
};
