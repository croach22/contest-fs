import { removeEmptyTracks } from "../../utils/remove-empty-tracks";
import {
  getMainTrackIndex,
  ripplePrimaryTrack,
} from "../../utils/magnetic-timeline";
import { getOrphanedAssetIds } from "../get-orphaned-asset";
import { EditorState, UndoableState } from "../types";
import { setSelectedItems } from "./set-selected-items";

export const deleteItems = (state: EditorState, idsToDelete: string[]) => {
  const tracks = state.undoableState.tracks;
  const mainTrackIndex = getMainTrackIndex(tracks);

  const idsToDeleteSet = new Set(idsToDelete);

  // Delete linked items on other tracks that overlap with main track deletions
  for (const id of idsToDelete) {
    const trackIndex = tracks.findIndex((t) => t.items.includes(id));
    if (trackIndex !== mainTrackIndex || trackIndex === -1) {
      continue;
    }
    const item = state.undoableState.items[id];
    if (!item) {
      continue;
    }
    const start = item.from;
    const end = item.from + item.durationInFrames;

    tracks.forEach((track, idx) => {
      if (idx === mainTrackIndex) {
        return;
      }
      track.items.forEach((otherId) => {
        if (idsToDeleteSet.has(otherId)) {
          return;
        }
        const otherItem = state.undoableState.items[otherId];
        if (!otherItem) {
          return;
        }
        const otherStart = otherItem.from;
        const otherEnd = otherItem.from + otherItem.durationInFrames;
        const overlaps = otherStart < end && otherEnd > start;
        if (overlaps) {
          idsToDeleteSet.add(otherId);
        }
      });
    });
  }

  const newTracks = state.undoableState.tracks.map((track) => {
    const items = track.items.filter((itemId) => {
      if (idsToDeleteSet.has(itemId)) {
        return false;
      }

      return true;
    });

    // Don't create a new object if no items were deleted
    if (items.length === track.items.length) {
      return track;
    }

    return {
      ...track,
      items: items,
    };
  });

  const newState: UndoableState = {
    ...state.undoableState,
    tracks: removeEmptyTracks(newTracks),
    items: {
      ...state.undoableState.items,
    },
    assets: {
      ...state.undoableState.assets,
    },
  };

  for (const id of idsToDeleteSet) {
    delete newState.items[id];
  }

  const orphanedAssetIds = getOrphanedAssetIds({
    items: newState.items,
    assets: newState.assets,
  });

  for (const assetId of orphanedAssetIds) {
    delete newState.assets[assetId.id];
    const asset = state.undoableState.assets[assetId.id];
    if (!asset) {
      throw new Error("Asset not found");
    }

    const exists = state.undoableState.deletedAssets.find(
      (deletedAsset) => deletedAsset.assetId === assetId.id,
    );
    if (exists) {
      continue;
    }

    newState.deletedAssets.push({
      assetId: assetId.id,
      remoteUrl: asset.remoteUrl,
      remoteFileKey: asset.remoteFileKey,
      statusAtDeletion: state.assetStatus[assetId.id],
    });
  }

  const newSelectedItems = state.selectedItems.filter(
    (id) => !idsToDeleteSet.has(id),
  );

  const withRipple = ripplePrimaryTrack({
    state: {
      ...state,
      undoableState: newState,
    },
    primaryTrackIndex: mainTrackIndex,
  });

  return setSelectedItems(withRipple, newSelectedItems);
};
