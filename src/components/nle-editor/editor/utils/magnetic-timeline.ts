import { changeItem } from "../state/actions/change-item";
import { EditorState, TrackType } from "../state/types";
import { generateRandomId } from "./generate-random-id";

type ItemTiming = { from: number; durationInFrames: number };

export const getMainTrackIndex = (tracks: TrackType[]): number => {
  if (!tracks.length) {
    return 0;
  }
  return tracks.length - 1;
};

const resolvePrimaryTrackIndex = (
  tracks: TrackType[],
  primaryTrackIndex?: number,
) => {
  return typeof primaryTrackIndex === "number"
    ? primaryTrackIndex
    : getMainTrackIndex(tracks);
};

const getItemEnd = (item: ItemTiming) => item.from + item.durationInFrames;

// Use when all ids are valid items; avoids per-item null checks.
const sortIdsByFrom = (items: Record<string, ItemTiming>, ids: string[]) => {
  return [...ids].sort((a, b) => items[a].from - items[b].from);
};

// Safe variant for partial/mutable item maps where some ids may be missing.
const sortIdsByFromSafe = (
  items: Record<string, ItemTiming>,
  ids: string[],
) => {
  return [...ids].sort((a, b) => (items[a]?.from ?? 0) - (items[b]?.from ?? 0));
};

// Stable order for equal start times, preserving original track order.
const sortIdsByFromStable = (
  items: Record<string, ItemTiming>,
  ids: string[],
) => {
  return ids
    .map((id, index) => ({ id, index }))
    .sort((a, b) => {
      const fromA = items[a.id]?.from ?? 0;
      const fromB = items[b.id]?.from ?? 0;

      if (fromA === fromB) {
        return a.index - b.index;
      }

      return fromA - fromB;
    })
    .map((entry) => entry.id);
};

const getStableTrackOrder = (
  track: TrackType,
  items: Record<string, ItemTiming>,
) => {
  return sortIdsByFromStable(items, track.items);
};

const mergePreferredOrder = (track: TrackType, preferredIds: string[]) => {
  const trackIds = new Set(track.items);
  const ordered = preferredIds.filter((id) => trackIds.has(id));
  if (ordered.length === track.items.length) {
    return ordered;
  }

  const orderedSet = new Set(ordered);
  const remaining = track.items.filter((id) => !orderedSet.has(id));
  return [...ordered, ...remaining];
};

const sortTracksByFrom = (state: EditorState): EditorState => {
  const { tracks, items } = state.undoableState;
  let didReorder = false;

  const sortedTracks: TrackType[] = tracks.map((track) => {
    if (track.items.length < 2) {
      return track;
    }

    let isSorted = true;
    for (let i = 1; i < track.items.length; i++) {
      const previousFrom = items[track.items[i - 1]].from;
      const currentFrom = items[track.items[i]].from;
      if (currentFrom < previousFrom) {
        isSorted = false;
        break;
      }
    }

    if (isSorted) {
      return track;
    }

    didReorder = true;

    return {
      ...track,
      items: sortIdsByFrom(items, track.items),
    };
  });

  if (!didReorder) {
    return state;
  }

  return {
    ...state,
    undoableState: {
      ...state.undoableState,
      tracks: sortedTracks,
    },
  };
};

export const ensureNoTrackCollisions = (
  state: EditorState,
  {
    preservePrimaryPositions = false,
  }: { preservePrimaryPositions?: boolean } = {},
): EditorState => {
  const primaryTrackId =
    state.undoableState.tracks[getMainTrackIndex(state.undoableState.tracks)]
      ?.id ?? null;

  const updatedItems = { ...state.undoableState.items };
  let workingTracks: TrackType[] = state.undoableState.tracks.map((track) => ({
    ...track,
    items: [...track.items],
  }));

  let changed = false;

  // Keep primary track contiguous by shifting start times like before.
  if (primaryTrackId) {
    const primaryIndex = workingTracks.findIndex(
      (track) => track.id === primaryTrackId,
    );

    if (primaryIndex !== -1) {
      const primary = workingTracks[primaryIndex];
      const sortedPrimaryIds = sortIdsByFromSafe(updatedItems, primary.items);

      if (!preservePrimaryPositions) {
        let cursor = 0;
        for (const id of sortedPrimaryIds) {
          const item = updatedItems[id];
          if (!item) {
            continue;
          }

          // Keep the primary track contiguous—never allow gaps.
          const desiredFrom = cursor;
          if (desiredFrom !== item.from) {
            changed = true;
            updatedItems[id] = {
              ...item,
              from: desiredFrom,
            };
          }

          const latest = updatedItems[id];
          cursor =
            (latest?.from ?? desiredFrom) +
            (latest?.durationInFrames ?? item.durationInFrames);
        }
      }

      workingTracks[primaryIndex] = {
        ...primary,
        items: sortedPrimaryIds,
      };
    }
  }

  // We'll reassign non-primary items while preserving their timing.
  workingTracks = workingTracks.map((track) =>
    track.id === primaryTrackId ? track : { ...track, items: [] },
  );

  const overlapsExistingOnTrack = (
    trackIndex: number,
    item: { from: number; durationInFrames: number; id: string },
  ) => {
    const track = workingTracks[trackIndex];
    if (!track) {
      return true;
    }

    const start = item.from;
    const end = getItemEnd(item);

    return track.items.some((existingId) => {
      if (existingId === item.id) {
        return false;
      }

      const existing = updatedItems[existingId];
      if (!existing) {
        return false;
      }

      const existingStart = existing.from;
      const existingEnd = getItemEnd(existing);

      return existingStart < end && existingEnd > start;
    });
  };

  const placeItemOnTrack = (itemId: string, preferredTrackId: string) => {
    const item = updatedItems[itemId];
    if (!item) {
      return;
    }

    const preferredIndex = workingTracks.findIndex(
      (track) => track.id === preferredTrackId,
    );
    const primaryIndex = primaryTrackId
      ? workingTracks.findIndex((track) => track.id === primaryTrackId)
      : -1;

    const searchOrder: number[] = [];
    if (preferredIndex !== -1) {
      searchOrder.push(preferredIndex);
    }
    for (let i = preferredIndex - 1; i >= 0; i--) {
      searchOrder.push(i);
    }
    for (
      let i = preferredIndex === -1 ? 0 : preferredIndex + 1;
      i < workingTracks.length;
      i++
    ) {
      searchOrder.push(i);
    }

    for (const idx of searchOrder) {
      if (idx === primaryIndex) {
        continue;
      }

      if (overlapsExistingOnTrack(idx, item)) {
        continue;
      }

      workingTracks[idx] = {
        ...workingTracks[idx],
        items: [...workingTracks[idx].items, itemId],
      };

      if (idx !== preferredIndex) {
        changed = true;
      }
      return;
    }

    const insertIndex =
      primaryIndex === -1 ? workingTracks.length : primaryIndex;
    const newTrack: TrackType = {
      id: generateRandomId(),
      items: [itemId],
      hidden: false,
      muted: false,
    };

    workingTracks = [
      ...workingTracks.slice(0, insertIndex),
      newTrack,
      ...workingTracks.slice(insertIndex),
    ];

    changed = true;
  };

  for (const track of state.undoableState.tracks) {
    if (track.id === primaryTrackId) {
      continue;
    }

    const sortedIds = sortIdsByFromSafe(updatedItems, track.items);

    for (const id of sortedIds) {
      placeItemOnTrack(id, track.id);
    }
  }

  workingTracks = workingTracks.map((track) => ({
    ...track,
    items: sortIdsByFromSafe(updatedItems, track.items),
  }));

  const tracksUnchanged =
    workingTracks.length === state.undoableState.tracks.length &&
    workingTracks.every((track, idx) => {
      const prev = state.undoableState.tracks[idx];
      return (
        track.id === prev.id &&
        track.hidden === prev.hidden &&
        track.muted === prev.muted &&
        track.items.length === prev.items.length &&
        track.items.every((id, itemIdx) => id === prev.items[itemIdx])
      );
    });

  if (!changed && tracksUnchanged) {
    return state;
  }

  return {
    ...state,
    undoableState: {
      ...state.undoableState,
      items: updatedItems,
      tracks: workingTracks,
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

const shiftItemsEndingBeforeFrame = ({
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
      if (!item) {
        continue;
      }

      const itemEnd = getItemEnd(item);
      if (itemEnd > frame) {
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
  if (startDelta === 0) {
    return { state, linkedIds: [] };
  }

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

// Rebuild the primary track so clips are contiguous in the order expressed by
// the dropped state, and carry along any linked items that started together.
export const reflowPrimaryTrack = ({
  workingState,
  previousState,
  primaryTrackIndex,
  skipLinkedItemIds,
  orderedPrimaryIds,
}: {
  workingState: EditorState;
  previousState: EditorState;
  primaryTrackIndex: number;
  skipLinkedItemIds?: Set<string>;
  orderedPrimaryIds?: string[];
}): EditorState => {
  const primaryTrack = workingState.undoableState.tracks[primaryTrackIndex];
  if (!primaryTrack) {
    return workingState;
  }

  const items = workingState.undoableState.items;
  const previousItems = previousState.undoableState.items;

  const orderedPrimary =
    orderedPrimaryIds && orderedPrimaryIds.length > 0
      ? mergePreferredOrder(primaryTrack, orderedPrimaryIds)
      : sortIdsByFromStable(items, primaryTrack.items);

  let cursor = 0;
  let updatedState = workingState;
  const skipItemIds = new Set<string>(skipLinkedItemIds ?? []);

  for (const id of orderedPrimary) {
    const currentItem = updatedState.undoableState.items[id];
    if (!currentItem) {
      continue;
    }

    const newFrom = cursor;
    const previousStart = previousItems[id]?.from ?? currentItem.from;
    const startDeltaFromPrevious = newFrom - previousStart;

    if (currentItem.from !== newFrom) {
      updatedState = changeItem(updatedState, id, (prev) => ({
        ...prev,
        from: newFrom,
      }));
    }

    if (startDeltaFromPrevious !== 0) {
      const { state: withLinked, linkedIds } = syncLinkedItemsWithSameBounds({
        state: updatedState,
        previousItemStart: previousStart,
        startDelta: startDeltaFromPrevious,
        editedItemId: id,
        skipItemIds,
      });

      updatedState = withLinked;
      linkedIds.forEach((linkedId) => skipItemIds.add(linkedId));
    }

    skipItemIds.add(id);

    const latest = updatedState.undoableState.items[id];
    cursor =
      (latest?.from ?? newFrom) +
      (latest?.durationInFrames ?? currentItem.durationInFrames);
  }

  return sortTracksByFrom(updatedState);
};

const getPrimaryTrack = (
  state: EditorState,
  primaryTrackIndex?: number,
): TrackType | null => {
  const resolvedPrimaryTrackIndex = resolvePrimaryTrackIndex(
    state.undoableState.tracks,
    primaryTrackIndex,
  );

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
  const targetEnd = getItemEnd(target);

  return primaryTrack.items
    .map((id) => items[id])
    .filter((item): item is NonNullable<(typeof items)[keyof typeof items]> =>
      Boolean(item),
    )
    .filter((item) => {
      const start = item.from;
      const end = getItemEnd(item);
      return start < targetEnd && end > targetStart;
    })
    .sort((a, b) => a.from - b.from);
};

const resolvePrimaryCollisionsWithPinned = ({
  state,
  primaryTrackIndex,
  pinnedItemId,
}: {
  state: EditorState;
  primaryTrackIndex: number;
  pinnedItemId: string;
}): EditorState => {
  const track = state.undoableState.tracks[primaryTrackIndex];
  const pinned = state.undoableState.items[pinnedItemId];

  if (!track || !pinned) {
    return state;
  }

  const pinnedStart = pinned.from;
  const pinnedEnd = getItemEnd(pinned);

  const sortedIds = sortIdsByFromSafe(state.undoableState.items, track.items);

  let nextState = state;
  let cursor = 0;

  for (const id of sortedIds) {
    const item = nextState.undoableState.items[id];
    if (!item) {
      continue;
    }

    if (id === pinnedItemId) {
      cursor = Math.max(cursor, pinnedEnd);
      continue;
    }

    const overlapsPinned =
      item.from < pinnedEnd && getItemEnd(item) > pinnedStart;

    let desiredFrom = item.from;
    if (overlapsPinned) {
      desiredFrom = Math.max(cursor, pinnedEnd);
    } else {
      desiredFrom = Math.max(cursor, item.from);
    }

    if (desiredFrom !== item.from) {
      nextState = changeItem(nextState, id, (prev) => ({
        ...prev,
        from: desiredFrom,
      }));
    }

    const latest = nextState.undoableState.items[id];
    cursor =
      (latest?.from ?? desiredFrom) +
      (latest?.durationInFrames ?? item.durationInFrames);
  }

  return sortTracksByFrom(nextState);
};

export const applyMagneticChangeForPrimaryClip = ({
  state,
  previousItem,
  updatedItem,
  trackIndex,
  primaryTrackIndex,
  skipItemIds = new Set<string>(),
  shouldShiftFollowers = true,
  shouldShiftNonPrimaryTracks = true,
}: {
  state: EditorState;
  previousItem: { from: number; durationInFrames: number; id: string };
  updatedItem: { from: number; durationInFrames: number; id: string };
  trackIndex: number;
  primaryTrackIndex?: number;
  skipItemIds?: Set<string>;
  shouldShiftFollowers?: boolean;
  shouldShiftNonPrimaryTracks?: boolean;
}): EditorState => {
  const resolvedPrimaryTrackIndex = resolvePrimaryTrackIndex(
    state.undoableState.tracks,
    primaryTrackIndex,
  );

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
  const previousEnd = getItemEnd(previousItem);
  const newEnd = getItemEnd(updatedItem);
  const endDelta = newEnd - previousEnd;
  const shouldShiftOtherTracks =
    shouldShiftFollowers && shouldShiftNonPrimaryTracks;

  if (startDelta === 0 && endDelta === 0) {
    return nextState;
  }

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

  if (shouldShiftFollowers && trackIndex === resolvedPrimaryTrackIndex) {
    nextState = resolvePrimaryCollisionsWithPinned({
      state: nextState,
      primaryTrackIndex: resolvedPrimaryTrackIndex,
      pinnedItemId: updatedItem.id,
    });
  }

  // If start moves to the right, trim overlapping items on other tracks so they don't start before the main clip.
  if (shouldShiftOtherTracks && startDelta > 0) {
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
        const itemEnd = getItemEnd(item);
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

  if (shouldShiftOtherTracks && endDelta !== 0) {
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

export const applyMagneticChangeForPrimaryClipLeft = ({
  state,
  previousItem,
  updatedItem,
  trackIndex,
  primaryTrackIndex,
  skipItemIds = new Set<string>(),
  shouldShiftNonPrimaryTracks = true,
}: {
  state: EditorState;
  previousItem: { from: number; durationInFrames: number; id: string };
  updatedItem: { from: number; durationInFrames: number; id: string };
  trackIndex: number;
  primaryTrackIndex?: number;
  skipItemIds?: Set<string>;
  shouldShiftNonPrimaryTracks?: boolean;
}): EditorState => {
  const resolvedPrimaryTrackIndex = resolvePrimaryTrackIndex(
    state.undoableState.tracks,
    primaryTrackIndex,
  );

  if (trackIndex !== resolvedPrimaryTrackIndex) {
    return state;
  }

  const existingItem = state.undoableState.items[updatedItem.id];

  let nextState = state;
  let adjustedUpdatedItem = updatedItem;

  if (existingItem !== updatedItem) {
    nextState = changeItem(nextState, updatedItem.id, (prev) => ({
      ...prev,
      from: updatedItem.from,
      durationInFrames: updatedItem.durationInFrames,
    }));
    adjustedUpdatedItem =
      nextState.undoableState.items[updatedItem.id] ?? adjustedUpdatedItem;
  }

  const startDelta = adjustedUpdatedItem.from - previousItem.from;
  if (startDelta === 0) {
    return nextState;
  }

  skipItemIds.add(adjustedUpdatedItem.id);

  const { state: withLinked, linkedIds } = syncLinkedItemsWithSameBounds({
    state: nextState,
    previousItemStart: previousItem.from,
    startDelta,
    editedItemId: adjustedUpdatedItem.id,
    skipItemIds,
  });

  nextState = withLinked;
  linkedIds.forEach((id) => skipItemIds.add(id));

  if (shouldShiftNonPrimaryTracks) {
    nextState = shiftItemsEndingBeforeFrame({
      state: nextState,
      frame: previousItem.from,
      delta: startDelta,
      skipItemIds,
    });
  } else {
    const primaryTrack =
      nextState.undoableState.tracks[resolvedPrimaryTrackIndex];
    if (primaryTrack) {
      for (const itemId of primaryTrack.items) {
        if (skipItemIds.has(itemId)) {
          continue;
        }
        const item = nextState.undoableState.items[itemId];
        if (!item) {
          continue;
        }
        const itemEnd = getItemEnd(item);
        if (itemEnd > previousItem.from) {
          continue;
        }
        nextState = changeItem(nextState, itemId, (prev) => ({
          ...prev,
          from: Math.max(0, prev.from + startDelta),
        }));
      }
    }
    nextState = sortTracksByFrom(nextState);
  }

  return ensureNoTrackCollisions(nextState, { preservePrimaryPositions: true });
};

export const ripplePrimaryTrack = ({
  state,
  primaryTrackIndex,
  shouldShiftNonPrimaryTracks = true,
}: {
  state: EditorState;
  primaryTrackIndex?: number;
  shouldShiftNonPrimaryTracks?: boolean;
}): EditorState => {
  const resolvedPrimaryTrackIndex = resolvePrimaryTrackIndex(
    state.undoableState.tracks,
    primaryTrackIndex,
  );

  const primaryTrack =
    state.undoableState.tracks[resolvedPrimaryTrackIndex] ?? null;

  if (!primaryTrack) {
    return state;
  }

  const sortedIds = sortIdsByFromSafe(
    state.undoableState.items,
    primaryTrack.items,
  );

  let workingState = state;
  let cursor = 0;

  for (const itemId of sortedIds) {
    const currentItem = workingState.undoableState.items[itemId];
    if (!currentItem) {
      continue;
    }

    if (currentItem.from <= cursor) {
      cursor = getItemEnd(currentItem);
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
      shouldShiftNonPrimaryTracks,
    });

    const latest = workingState.undoableState.items[itemId];
    cursor =
      (latest?.from ?? updatedItem.from) +
      (latest?.durationInFrames ?? updatedItem.durationInFrames);
  }

  return ensureNoTrackCollisions(sortTracksByFrom(workingState));
};

export const ripplePrimaryTrackLeft = ({
  state,
  pinnedItemId,
  primaryTrackIndex,
  orderedPrimaryIds,
}: {
  state: EditorState;
  pinnedItemId: string;
  primaryTrackIndex?: number;
  orderedPrimaryIds?: string[];
}): EditorState => {
  const resolvedPrimaryTrackIndex = resolvePrimaryTrackIndex(
    state.undoableState.tracks,
    primaryTrackIndex,
  );

  const primaryTrack =
    state.undoableState.tracks[resolvedPrimaryTrackIndex] ?? null;

  if (!primaryTrack) {
    return state;
  }

  const items = state.undoableState.items;
  const pinnedItem = items[pinnedItemId];
  if (!pinnedItem) {
    return state;
  }

  let orderedPrimary =
    orderedPrimaryIds && orderedPrimaryIds.length > 0
      ? mergePreferredOrder(primaryTrack, orderedPrimaryIds)
      : getStableTrackOrder(primaryTrack, items);

  let pinnedIndex = orderedPrimary.indexOf(pinnedItemId);
  if (pinnedIndex === -1 && orderedPrimaryIds && orderedPrimaryIds.length > 0) {
    orderedPrimary = getStableTrackOrder(primaryTrack, items);
    pinnedIndex = orderedPrimary.indexOf(pinnedItemId);
    if (pinnedIndex === -1) {
      return state;
    }
  }
  if (pinnedIndex <= 0) {
    return state;
  }

  const previousState = state;
  let workingState = state;
  let cursor = pinnedItem.from;
  const skipItemIds = new Set<string>([pinnedItemId]);

  for (let i = pinnedIndex - 1; i >= 0; i--) {
    const itemId = orderedPrimary[i];
    const currentItem = workingState.undoableState.items[itemId];
    if (!currentItem) {
      continue;
    }

    const desiredFrom = cursor - currentItem.durationInFrames;
    const previousStart =
      previousState.undoableState.items[itemId]?.from ?? currentItem.from;
    const startDelta = desiredFrom - previousStart;

    if (startDelta !== 0) {
      workingState = changeItem(workingState, itemId, (prev) => ({
        ...prev,
        from: desiredFrom,
      }));

      const { state: withLinked, linkedIds } = syncLinkedItemsWithSameBounds({
        state: workingState,
        previousItemStart: previousStart,
        startDelta,
        editedItemId: itemId,
        skipItemIds,
      });

      workingState = withLinked;
      linkedIds.forEach((linkedId) => skipItemIds.add(linkedId));
    }

    skipItemIds.add(itemId);
    cursor = desiredFrom;
  }

  const pinnedAfter = workingState.undoableState.items[pinnedItemId];
  if (!pinnedAfter) {
    return state;
  }

  cursor = getItemEnd(pinnedAfter);

  for (let i = pinnedIndex + 1; i < orderedPrimary.length; i++) {
    const itemId = orderedPrimary[i];
    const currentItem = workingState.undoableState.items[itemId];
    if (!currentItem) {
      continue;
    }

    const desiredFrom = cursor;
    const previousStart =
      previousState.undoableState.items[itemId]?.from ?? currentItem.from;
    const startDelta = desiredFrom - previousStart;

    if (startDelta !== 0) {
      workingState = changeItem(workingState, itemId, (prev) => ({
        ...prev,
        from: desiredFrom,
      }));

      const { state: withLinked, linkedIds } = syncLinkedItemsWithSameBounds({
        state: workingState,
        previousItemStart: previousStart,
        startDelta,
        editedItemId: itemId,
        skipItemIds,
      });

      workingState = withLinked;
      linkedIds.forEach((linkedId) => skipItemIds.add(linkedId));
    }

    skipItemIds.add(itemId);
    const latest = workingState.undoableState.items[itemId];
    cursor =
      (latest?.from ?? desiredFrom) +
      (latest?.durationInFrames ?? currentItem.durationInFrames);
  }

  return ensureNoTrackCollisions(sortTracksByFrom(workingState), {
    preservePrimaryPositions: true,
  });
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
  const preferredPrimaryOrder = (() => {
    if (nextState.undoableState.tracks.length === 0) {
      return undefined;
    }
    const preferredPrimaryId =
      typeof primaryTrackIndex === "number"
        ? (nextState.undoableState.tracks[primaryTrackIndex]?.id ?? null)
        : (nextState.undoableState.tracks[
            getMainTrackIndex(nextState.undoableState.tracks)
          ]?.id ?? null);
    if (!preferredPrimaryId) {
      return undefined;
    }
    return (
      nextState.undoableState.tracks.find(
        (track) => track.id === preferredPrimaryId,
      )?.items ?? undefined
    );
  })();

  const workingState = sortTracksByFrom(nextState);
  const previousPrimaryTrackIndex =
    typeof primaryTrackIndex === "number"
      ? primaryTrackIndex
      : getMainTrackIndex(previousState.undoableState.tracks);
  const previousPrimaryTrack =
    previousState.undoableState.tracks[previousPrimaryTrackIndex] ?? null;
  const previousPrimaryId = previousPrimaryTrack?.id ?? null;
  const resolvedPrimaryIndex = previousPrimaryId
    ? workingState.undoableState.tracks.findIndex(
        (track) => track.id === previousPrimaryId,
      )
    : getMainTrackIndex(workingState.undoableState.tracks);
  const primaryIndex =
    resolvedPrimaryIndex === -1
      ? getMainTrackIndex(workingState.undoableState.tracks)
      : resolvedPrimaryIndex;
  const changedIds = new Set<string>();

  const primaryTrack = workingState.undoableState.tracks[primaryIndex] ?? null;

  if (!primaryTrack) {
    return workingState;
  }

  const movedOffPrimaryIds = new Set<string>();
  if (previousPrimaryTrack) {
    const currentPrimaryIds = new Set(primaryTrack.items);
    for (const id of previousPrimaryTrack.items) {
      if (!currentPrimaryIds.has(id)) {
        movedOffPrimaryIds.add(id);
      }
    }
  }

  for (const itemId of primaryTrack.items) {
    const previousItem = previousState.undoableState.items[itemId];
    const currentItem = workingState.undoableState.items[itemId];

    if (
      previousItem &&
      currentItem &&
      (previousItem.from !== currentItem.from ||
        previousItem.durationInFrames !== currentItem.durationInFrames)
    ) {
      changedIds.add(itemId);
    }
  }

  const reflowed = reflowPrimaryTrack({
    workingState,
    previousState,
    primaryTrackIndex: primaryIndex,
    skipLinkedItemIds: movedOffPrimaryIds,
    orderedPrimaryIds: preferredPrimaryOrder,
  });

  const finalState = ensureNoTrackCollisions(sortTracksByFrom(reflowed));

  // If magnetic adjustments ended up undoing the requested primary-track move,
  // fall back to the straight drag result so the drop is honored.
  if (
    hasRevertedPrimaryChanges({
      changedIds,
      previousState,
      finalState,
    })
  ) {
    return ensureNoTrackCollisions(sortTracksByFrom(nextState));
  }

  return finalState;
};

const hasRevertedPrimaryChanges = ({
  changedIds,
  previousState,
  finalState,
}: {
  changedIds: Set<string>;
  previousState: EditorState;
  finalState: EditorState;
}): boolean => {
  if (changedIds.size === 0) {
    return false;
  }

  for (const id of changedIds) {
    const prev = previousState.undoableState.items[id];
    const fin = finalState.undoableState.items[id];
    if (
      !prev ||
      !fin ||
      prev.from !== fin.from ||
      prev.durationInFrames !== fin.durationInFrames
    ) {
      return false;
    }
  }
  return true;
};
