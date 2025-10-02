import { PlayerRef } from "@remotion/player";
import { TimelineWriteOnlyContext } from "../context-provider";
import { makeItem } from "../items/make-item";
import { addItem, addItemInSpace } from "../state/actions/add-item";
import { addAssetToState } from "../state/actions/add-asset-to-state";
import { isTimelineEmpty } from "../utils/is-timeline-empty";
import { finishUpload } from "../state/actions/finish-upload";
import { TrackType } from "../state/types";

export type RemoteDropInput = {
  url: string;
  filename: string;
  databaseId?: number;
};

export const addRemoteAsset = async ({
  remote,
  timelineWriteContext,
  playerRef,
  dropPosition,
  fps,
  compositionWidth,
  compositionHeight,
  tracks,
  insertionTrackIndex,
}: {
  remote: RemoteDropInput;
  timelineWriteContext: TimelineWriteOnlyContext;
  playerRef: React.RefObject<PlayerRef | null>;
  dropPosition: { x: number; y: number } | null;
  fps: number;
  compositionWidth: number;
  compositionHeight: number;
  tracks: TrackType[];
  insertionTrackIndex?: number | null;
}): Promise<{ itemId: string; assetId: string }> => {
  const { setState } = timelineWriteContext;

  const res = await fetch(remote.url);
  if (!res.ok) {
    throw new Error(`Could not fetch asset: ${remote.url}`);
  }
  const blob = await res.blob();

  const overrideAssetId =
    typeof remote.databaseId === "number"
      ? String(remote.databaseId)
      : undefined;

  const { item, asset } = await makeItem({
    file: blob,
    fps,
    compositionWidth,
    compositionHeight,
    playerRef,
    dropPosition,
    filename: remote.filename,
    remoteUrl: remote.url,
    remoteFileKey: "external",
    overrideAssetId,
  });

  const isEmpty = isTimelineEmpty(tracks);

  setState({
    update: (state) => {
      let newState = state;
      if (insertionTrackIndex === undefined || insertionTrackIndex === null) {
        newState = addItem({
          state,
          item,
          select: true,
          position: { type: "front" },
        });
      } else {
        const newTracks = addItemInSpace({
          tracks: state.undoableState.tracks,
          item,
          space: {
            trackIndex: insertionTrackIndex,
            forceCreateNewTrack:
              !state.undoableState.tracks[insertionTrackIndex],
          },
        });
        newState = {
          ...state,
          undoableState: {
            ...state.undoableState,
            tracks: newTracks,
            items: {
              ...state.undoableState.items,
              [item.id]: item,
            },
          },
          selectedItems: [item.id],
        };
      }

      const withAsset = addAssetToState({ state: newState, asset });
      return withAsset;
    },
    commitToUndoStack: true,
  });

  if (isEmpty) {
    setState({
      update: (state) => ({
        ...state,
        compositionWidth: item.width,
        compositionHeight: item.height,
      }),
      commitToUndoStack: true,
    });
  }

  // Mark as uploaded immediately since it's a remote asset
  setState({
    update: (state) =>
      finishUpload({
        state,
        asset,
        remoteUrl: remote.url,
        remoteFileKey: "external",
      }),
    commitToUndoStack: false,
  });

  return { itemId: item.id, assetId: asset.id };
};
