import { EditorStarterItem } from "../../../items/item-type";
import { TrackType } from "../../../state/types";
import { getMainTrackIndex } from "../../../utils/magnetic-timeline";
import { removeEmptyTracks } from "../../../utils/remove-empty-tracks";
import { DragPreviewState, PreviewPosition } from "../../drag-preview-provider";
import { insertNewTracks } from "./insert-new-tracks";
import { TrackInsertions } from "./types";

const calculateOriginalTrackIndex = ({
  currentIndex,
  trackInsertions,
}: {
  currentIndex: number;
  trackInsertions: TrackInsertions | null;
}): number => {
  if (!trackInsertions) {
    return currentIndex;
  }

  switch (trackInsertions.type) {
    case "top":
      return currentIndex - trackInsertions.count;
    case "bottom":
      return currentIndex;
    case "between":
      if (currentIndex < trackInsertions.trackIndex) {
        // Tracks before insertion point keep their original index
        return currentIndex;
      }
      if (currentIndex < trackInsertions.trackIndex + trackInsertions.count) {
        // New tracks have no original index
        return -1;
      }
      // Tracks after insertion point are shifted back
      return currentIndex - trackInsertions.count;
    default:
      throw new Error(
        `Unexpected trackInsertions: ${JSON.stringify(trackInsertions satisfies never)}`,
      );
  }
};

const getTrackItemsWithoutDraggedOnes = ({
  originalIdx,
  prevTracks,
  itemsToDrag,
}: {
  originalIdx: number;
  prevTracks: TrackType[];
  itemsToDrag: string[];
}): string[] => {
  if (originalIdx < 0 || originalIdx >= prevTracks.length) {
    return [];
  }

  return prevTracks[originalIdx].items.filter(
    (itemId) => !itemsToDrag.includes(itemId),
  );
};

const buildTrackItemsMap = ({
  expandedTracks,
  prevTracks,
  itemsToDrag,
  trackInsertions,
}: {
  expandedTracks: TrackType[];
  prevTracks: TrackType[];
  itemsToDrag: string[];
  trackInsertions: TrackInsertions | null;
}): Map<number, string[]> => {
  const trackItemsMap = new Map<number, string[]>();

  for (let idx = 0; idx < expandedTracks.length; idx++) {
    const originalIdx = calculateOriginalTrackIndex({
      currentIndex: idx,
      trackInsertions,
    });
    const trackItems = getTrackItemsWithoutDraggedOnes({
      originalIdx,
      prevTracks,
      itemsToDrag,
    });
    trackItemsMap.set(idx, trackItems);
  }

  return trackItemsMap;
};

const applyPositionsToMaps = ({
  trackItemsMap,
  items,
  newPositions,
}: {
  trackItemsMap: Map<number, string[]>;
  items: Record<string, EditorStarterItem>;
  newPositions: PreviewPosition[];
}): Record<string, EditorStarterItem> => {
  const newItems: Record<string, EditorStarterItem> = { ...items };

  for (const newPos of newPositions) {
    const trackItems = trackItemsMap.get(newPos.trackIndex) || [];
    trackItems.push(newPos.id);
    trackItemsMap.set(newPos.trackIndex, trackItems);

    newItems[newPos.id] = {
      ...items[newPos.id],
      from: newPos.from,
      durationInFrames: newPos.durationInFrames,
    };
  }

  return newItems;
};

/**
 * Rebuilds tracks from the track items map, sorting items by position
 */
const rebuildTracksFromMap = ({
  expandedTracks,
  trackItemsMap,
  newItems,
  prevItems,
  itemsBeingDragged,
  primaryTrackId,
}: {
  expandedTracks: TrackType[];
  trackItemsMap: Map<number, string[]>;
  newItems: Record<string, EditorStarterItem>;
  prevItems: Record<string, EditorStarterItem>;
  itemsBeingDragged: string[];
  primaryTrackId: string | null;
}): TrackType[] => {
  const draggedItems = new Set(itemsBeingDragged);
  const dragDirections = new Map<string, number>();
  for (const itemId of itemsBeingDragged) {
    const prevFrom = prevItems[itemId]?.from;
    const nextFrom = newItems[itemId]?.from;
    if (typeof prevFrom !== "number" || typeof nextFrom !== "number") {
      dragDirections.set(itemId, 0);
      continue;
    }

    const delta = nextFrom - prevFrom;
    dragDirections.set(itemId, delta === 0 ? 0 : delta > 0 ? 1 : -1);
  }

  return expandedTracks.map((track, idx) => {
    const trackItems = trackItemsMap.get(idx);
    if (!trackItems) {
      throw new Error(
        `Track items not found for index: ${idx}, expandedTracks length: ${expandedTracks.length}`,
      );
    }

    const isPrimaryTrack =
      primaryTrackId !== null && track.id === primaryTrackId;
    const draggedOnTrack = isPrimaryTrack
      ? trackItems.filter((id) => draggedItems.has(id))
      : [];

    if (isPrimaryTrack && draggedOnTrack.length > 0) {
      const nonDragged = trackItems
        .filter((id) => !draggedItems.has(id))
        .sort((a, b) => (newItems[a]?.from ?? 0) - (newItems[b]?.from ?? 0));
      const draggedOrdered = draggedOnTrack
        .slice()
        .sort((a, b) => (newItems[a]?.from ?? 0) - (newItems[b]?.from ?? 0));
      const groupStart = Math.min(
        ...draggedOrdered.map((id) => newItems[id]?.from ?? 0),
      );
      const groupDirection = (() => {
        let sum = 0;
        for (const id of draggedOnTrack) {
          sum += dragDirections.get(id) ?? 0;
        }
        return sum === 0 ? 0 : sum > 0 ? 1 : -1;
      })();

      let insertIndex = -1;
      if (groupDirection > 0) {
        for (let i = 0; i < nonDragged.length; i++) {
          const item = newItems[nonDragged[i]];
          if (!item) {
            continue;
          }
          if (item.from < groupStart) {
            insertIndex = i;
            continue;
          }
          break;
        }
        insertIndex = insertIndex + 1;
      } else {
        insertIndex = nonDragged.findIndex((id) => {
          const item = newItems[id];
          if (!item) {
            return false;
          }
          return item.from + item.durationInFrames > groupStart;
        });
        if (insertIndex === -1) {
          insertIndex = nonDragged.length;
        }
      }

      const nextOrder = [
        ...nonDragged.slice(0, insertIndex),
        ...draggedOrdered,
        ...nonDragged.slice(insertIndex),
      ];

      return {
        ...track,
        items: nextOrder,
      };
    }

    trackItems.sort((a, b) => {
      const itemA = newItems[a];
      const itemB = newItems[b];
      const byFrom = itemA.from - itemB.from;
      if (byFrom !== 0) {
        return byFrom;
      }

      const aDragged = draggedItems.has(a);
      const bDragged = draggedItems.has(b);
      if (aDragged !== bDragged) {
        const draggedId = aDragged ? a : b;
        const direction = dragDirections.get(draggedId) ?? 0;
        if (direction < 0) {
          return aDragged ? -1 : 1;
        }
        if (direction > 0) {
          return aDragged ? 1 : -1;
        }
      }

      return 0;
    });

    return {
      ...track,
      items: trackItems,
    };
  });
};

export const applyNewPositionsToState = ({
  prevTracks,
  dragPreview,
  prevItems,
  shouldRemoveEmptyTracks,
}: {
  prevTracks: TrackType[];
  dragPreview: DragPreviewState;
  prevItems: Record<string, EditorStarterItem>;
  shouldRemoveEmptyTracks: boolean;
}): { tracks: TrackType[]; items: Record<string, EditorStarterItem> } => {
  const primaryTrackId = prevTracks[getMainTrackIndex(prevTracks)]?.id ?? null;

  const expandedTracks = insertNewTracks({
    tracks: prevTracks,
    trackInsertions: dragPreview.trackInsertions,
  });

  const trackItemsMap = buildTrackItemsMap({
    expandedTracks,
    prevTracks,
    itemsToDrag: dragPreview.itemsBeingDragged,
    trackInsertions: dragPreview.trackInsertions,
  });

  const newItems = applyPositionsToMaps({
    trackItemsMap,
    items: prevItems,
    newPositions: dragPreview.positions,
  });

  const newTracks = rebuildTracksFromMap({
    expandedTracks,
    trackItemsMap,
    newItems,
    prevItems,
    itemsBeingDragged: dragPreview.itemsBeingDragged,
    primaryTrackId,
  });

  const finalTracks = shouldRemoveEmptyTracks
    ? removeEmptyTracks(newTracks)
    : newTracks;

  return {
    tracks: finalTracks,
    items: newItems,
  };
};
