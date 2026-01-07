import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  AssetState,
  AudioAsset,
  EditorStarterAsset,
  GifAsset,
  ImageAsset,
  VideoAsset,
} from "./assets/assets";
import { getKeys } from "./caching/indexeddb";
import { isAssetCached, loadToBlobUrlOnce } from "./caching/load-to-blob-url";
import { CaptioningTask } from "./captioning/caption-state";
import { EditModeProvider } from "./edit-mode";
import { FEATURE_SAVE_BUTTON } from "./flags";
import { EditorStarterItem } from "./items/item-type";
import { TextItemHoverPreview } from "./items/text/override-text-item-with-hover-preview";
import { ItemBeingTrimmed } from "./items/trim-indicator";
import { RenderingTask } from "./rendering/render-state";
import { getInitialState } from "./state/initial-state";
import { loadLoop } from "./state/loop-persistance";
import { loadState } from "./state/persistance";
import { loadSnappingEnabled } from "./state/snapping-persistance";
import { getStateFromUrl } from "./state/state-from-url";
import {
  DEFAULT_TIMELINE_HEIGHT,
  loadTimelineHeight,
} from "./state/timeline-height-persistance";
import { EditorState, TrackType } from "./state/types";
import { DragPreviewProvider } from "./timeline/drag-preview-provider";
import { SnapPoint } from "./timeline/utils/snap-points";
import { updateAssetStatusAfterCleanup } from "./utils/asset-cleanup-utils";
import { createAssetStatusFromUndoableState } from "./utils/asset-status-utils";
import { getCompositionDuration } from "./utils/get-composition-duration";
import { TimelineZoomProvider } from "./utils/timeline-zoom-provider";
import { useUndoRedo } from "./utils/undo-redo";
import {
  IsAnImageError,
  parseMediaOnWebWorker,
} from "@remotion/media-parser/worker";
import { registerAutoSaveValidator } from "./state/auto-save-guard";

const isVideoAsset = (asset: EditorStarterAsset): asset is VideoAsset =>
  asset.type === "video";

const isGifAsset = (asset: EditorStarterAsset): asset is GifAsset =>
  asset.type === "gif";

const isImageAsset = (asset: EditorStarterAsset): asset is ImageAsset =>
  asset.type === "image";

const isAudioAsset = (asset: EditorStarterAsset): asset is AudioAsset =>
  asset.type === "audio";

const assetNeedsMetadataRepair = (asset: EditorStarterAsset): boolean => {
  if (!asset.remoteUrl) return false;

  if (!asset.size || asset.size <= 0) {
    return true;
  }

  if (isVideoAsset(asset) || isGifAsset(asset)) {
    return (
      !asset.durationInSeconds ||
      asset.durationInSeconds <= 0 ||
      asset.width <= 0 ||
      asset.height <= 0
    );
  }

  if (isImageAsset(asset)) {
    return asset.width <= 0 || asset.height <= 0;
  }

  if (isAudioAsset(asset)) {
    return !asset.durationInSeconds || asset.durationInSeconds <= 0;
  }

  return false;
};

const repairAssetMetadata = async (
  asset: EditorStarterAsset,
): Promise<EditorStarterAsset | null> => {
  if (!asset.remoteUrl) {
    return null;
  }

  try {
    const response = await fetch(asset.remoteUrl, { cache: "no-cache" });
    if (!response.ok) {
      throw new Error(`Failed to fetch asset: ${response.status}`);
    }

    const blob = await response.blob();
    const size = blob.size > 0 ? blob.size : Number(asset.size);

    // Handle image assets separately via the IsAnImageError helper
    if (isImageAsset(asset)) {
      try {
        const metadata = await parseMediaOnWebWorker({
          src: blob,
          fields: { dimensions: true },
          acknowledgeRemotionLicense: true,
        });
        const width = metadata.dimensions?.width ?? asset.width;
        const height = metadata.dimensions?.height ?? asset.height;
        return {
          ...asset,
          width,
          height,
          size,
        } as ImageAsset;
      } catch (error) {
        if (error instanceof IsAnImageError && error.dimensions) {
          return {
            ...asset,
            width: error.dimensions.width ?? asset.width,
            height: error.dimensions.height ?? asset.height,
            size,
          } as ImageAsset;
        }
        throw error;
      }
    }

    try {
      const metadata = await parseMediaOnWebWorker({
        src: blob,
        fields: {
          slowDurationInSeconds: true,
          dimensions: true,
          videoCodec: true,
          audioCodec: true,
        },
        acknowledgeRemotionLicense: true,
      });

      if (isAudioAsset(asset)) {
        const duration =
          metadata.slowDurationInSeconds ?? asset.durationInSeconds;
        return {
          ...asset,
          durationInSeconds: duration,
          size,
        } as AudioAsset;
      }

      const width = metadata.dimensions?.width;
      const height = metadata.dimensions?.height;
      const duration = metadata.slowDurationInSeconds;

      if (isVideoAsset(asset)) {
        return {
          ...asset,
          width: width ?? asset.width,
          height: height ?? asset.height,
          durationInSeconds: duration ?? asset.durationInSeconds,
          hasAudioTrack: metadata.audioCodec !== null,
          size,
        } as VideoAsset;
      }

      if (isGifAsset(asset)) {
        return {
          ...asset,
          width: width ?? asset.width,
          height: height ?? asset.height,
          durationInSeconds: duration ?? asset.durationInSeconds,
          size,
        } as GifAsset;
      }
    } catch (error) {
      if (
        error instanceof IsAnImageError &&
        error.dimensions &&
        isGifAsset(asset)
      ) {
        return {
          ...asset,
          width: error.dimensions.width ?? asset.width,
          height: error.dimensions.height ?? asset.height,
          size,
        } as GifAsset;
      }
      throw error;
    }

    return {
      ...asset,
      size,
    } as EditorStarterAsset;
  } catch (error) {
    // eslint-disable-next-line no-console
    console.warn("Failed to repair asset metadata", error);
    return null;
  }
};

export type SetState = (options: {
  update: EditorState | ((state: EditorState) => EditorState);
  commitToUndoStack: boolean;
}) => void;

export type TimelineWriteOnlyContext = {
  setState: SetState;
  undo: () => void;
  redo: () => void;
};

export interface TimelineContext {
  durationInFrames: number;
}

export interface TracksContext {
  tracks: TrackType[];
}

export interface FpsContext {
  fps: number;
}

export interface DimensionsContext {
  compositionWidth: number;
  compositionHeight: number;
}

export interface SelectedItemsContext {
  selectedItems: string[];
}

export interface AssetsContext {
  assets: Record<string, EditorStarterAsset>;
}

export interface AssetStatusContext {
  assetStatus: Record<string, AssetState>;
}

export interface CanUseUndoStackContext {
  canUndo: boolean;
  canRedo: boolean;
}

export interface CurrentStateContext {
  state: React.RefObject<EditorState>;
}

export interface AllItemsContext {
  items: Record<string, EditorStarterItem>;
}

export interface ActiveTimelineSnap {
  activeSnapPoint: SnapPoint | null;
}

export const TimelineContext = createContext<TimelineContext | null>(null);
export const TimelineWriteOnlyContext =
  createContext<TimelineWriteOnlyContext | null>(null);
export const RenderingContext = createContext<RenderingTask[] | null>(null);
export const FpsContext = createContext<FpsContext | null>(null);
export const DimensionsContext = createContext<DimensionsContext | null>(null);
export const SelectedItemsContext = createContext<SelectedItemsContext | null>(
  null,
);
export const AssetsContext = createContext<AssetsContext | null>(null);
export const AssetStatusContext = createContext<AssetStatusContext | null>(
  null,
);
export const TracksContext = createContext<TracksContext | null>(null);
export const AllItemsContext = createContext<AllItemsContext | null>(null);
export const FullStateContext = createContext<EditorState | null>(null);
export const CanUseUndoStackContext =
  createContext<CanUseUndoStackContext | null>(null);
export const CurrentStateContext = createContext<CurrentStateContext | null>(
  null,
);
export const TextItemEditingContext = createContext<string | null>(null);
export const TextItemHoverPreviewContext =
  createContext<TextItemHoverPreview | null>(null);
export const StateInitializedContext = createContext<boolean>(false);
export const CaptionStateContext = createContext<CaptioningTask[]>([]);
export const ItemsBeingTrimmedContext = createContext<ItemBeingTrimmed[]>([]);
export const LoopContext = createContext<boolean>(true);
export const TimelineHeightContext = createContext<number>(
  DEFAULT_TIMELINE_HEIGHT,
);
export const ActiveTimelineSnapContext =
  createContext<ActiveTimelineSnap | null>(null);

type ContextProviderProps = {
  children: React.ReactNode;
};

export const ContextProvider = ({ children }: ContextProviderProps) => {
  const [state, setStateWithoutHistory] = useState<EditorState>(() =>
    getInitialState(),
  );

  const imperativeState = useRef(state);
  imperativeState.current = state;

  const repairingAssetsRef = useRef<Set<string>>(new Set());
  const failedRepairsRef = useRef<Set<string>>(new Set());

  const loadAssetsFromCache = useCallback(
    async (assets: Record<string, EditorStarterAsset>) => {
      const keys = await getKeys();
      const assetIds = Object.keys(assets);

      for (const assetId of assetIds) {
        const asset = assets[assetId];
        const isDownloaded = isAssetCached(keys, asset);
        if (isDownloaded) {
          await loadToBlobUrlOnce(asset);
        }
      }
    },
    [],
  );

  const initialize = useCallback(async () => {
    if (!FEATURE_SAVE_BUTTON) {
      setStateWithoutHistory((prev) => ({
        ...prev,
        initialized: true,
        loop: loadLoop(),
        timelineHeight: loadTimelineHeight(),
        isSnappingEnabled: loadSnappingEnabled(),
      }));
      return;
    }

    const loadedStateFromUrl = getStateFromUrl();

    const loadedState = loadedStateFromUrl ?? loadState();
    if (!loadedState) {
      setStateWithoutHistory((prev) => ({
        ...prev,
        initialized: true,
        loop: loadLoop(),
        timelineHeight: loadTimelineHeight(),
        isSnappingEnabled: loadSnappingEnabled(),
      }));
      return;
    }

    if (loadedStateFromUrl) {
      window.history.replaceState({}, "", window.location.pathname);
    }

    setStateWithoutHistory((prev) => ({
      ...prev,
      undoableState: loadedState,
      initialized: true,
      loop: loadLoop(),
      timelineHeight: loadTimelineHeight(),
    }));

    void loadAssetsFromCache(loadedState.assets).catch((error) => {
      console.error("Failed to load cached assets", error);
    });

    void (async () => {
      const assetStatus = await createAssetStatusFromUndoableState(loadedState);
      setStateWithoutHistory((prev) => {
        // Update asset status after cleanup (remove status for deleted assets)
        const updatedAssetStatus = updateAssetStatusAfterCleanup(
          assetStatus,
          prev.undoableState,
        );

        return {
          ...prev,
          assetStatus: {
            ...updatedAssetStatus,
            ...prev.assetStatus,
          },
        };
      });
    })().catch((error) => {
      console.error("Failed to build asset status", error);
    });
  }, [loadAssetsFromCache]);

  useEffect(() => {
    // eslint-disable-next-line no-console
    initialize().catch(console.error);
  }, [initialize]);

  useEffect(() => {
    return registerAutoSaveValidator(() => {
      const undoable = imperativeState.current.undoableState;
      const hasItems = Object.keys(undoable.items).length > 0;
      const hasAssets = Object.keys(undoable.assets).length > 0;
      const hasDeleted = (undoable.deletedAssets ?? []).length > 0;
      return hasItems || hasAssets || hasDeleted;
    });
  }, []);

  useEffect(() => {
    if (!state.initialized) {
      return;
    }

    const entries = Object.entries(state.undoableState.assets);
    for (const [assetId, asset] of entries) {
      if (repairingAssetsRef.current.has(assetId)) {
        continue;
      }

      if (failedRepairsRef.current.has(assetId)) {
        continue;
      }

      if (!assetNeedsMetadataRepair(asset)) {
        continue;
      }

      repairingAssetsRef.current.add(assetId);

      void (async () => {
        const repaired = await repairAssetMetadata(asset);
        if (!repaired) {
          failedRepairsRef.current.add(assetId);
          repairingAssetsRef.current.delete(assetId);
          return;
        }

        setStateWithoutHistory((prev) => {
          const currentAsset = prev.undoableState.assets[assetId];
          if (!currentAsset) {
            repairingAssetsRef.current.delete(assetId);
            failedRepairsRef.current.delete(assetId);
            return prev;
          }

          const nextAssets = {
            ...prev.undoableState.assets,
            [assetId]: repaired,
          };

          repairingAssetsRef.current.delete(assetId);
          failedRepairsRef.current.delete(assetId);

          return {
            ...prev,
            undoableState: {
              ...prev.undoableState,
              assets: nextAssets,
            },
          };
        });
      })();
    }
  }, [setStateWithoutHistory, state.initialized, state.undoableState.assets]);

  const { undo, redo, pushHistory, canUndo, canRedo } = useUndoRedo(
    setStateWithoutHistory,
  );

  const isItemBeingTrimmed = state.itemsBeingTrimmed.length > 0;

  const durationInFrames = useMemo(() => {
    return getCompositionDuration(Object.values(state.undoableState.items));
  }, [state.undoableState.items]);

  const lastDurationWhileNotTrimming = useRef(durationInFrames);
  if (!isItemBeingTrimmed) {
    lastDurationWhileNotTrimming.current = durationInFrames;
  }

  const setStateWithPossibleStrictModeDoubleTrigger: SetState = useCallback(
    ({ update, commitToUndoStack }) => {
      setStateWithoutHistory((prev) => {
        const newState = typeof update === "function" ? update(prev) : update;

        if (commitToUndoStack) {
          pushHistory(newState.undoableState);
        }

        if (newState === prev) {
          return prev;
        }

        return newState;
      });
    },
    [pushHistory],
  );

  const setState: SetState = useCallback(
    ({ update, commitToUndoStack }) => {
      // The undo stack checks if the state was changed by reference.
      // If we have an action that changes the state and commits to the undo stack,
      // it could mutate the state twice due to the strict mode double trigger.

      // To avoid it, we first mutate the state, possibly twice.
      // Then we commit the undo stack without mutating the state.

      setStateWithPossibleStrictModeDoubleTrigger({
        update,
        commitToUndoStack: false,
      });
      if (commitToUndoStack) {
        setStateWithPossibleStrictModeDoubleTrigger({
          update: (s) => s,
          commitToUndoStack: true,
        });
      }
    },
    [setStateWithPossibleStrictModeDoubleTrigger],
  );

  const readContext = useMemo(
    (): TimelineContext => ({
      // We only re-draw the timeline once the trimming is done.
      durationInFrames: lastDurationWhileNotTrimming.current,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lastDurationWhileNotTrimming.current],
  );

  const fpsContext = useMemo(
    (): FpsContext => ({
      fps: state.undoableState.fps,
    }),
    [state.undoableState.fps],
  );

  const dimensionsContext = useMemo(
    (): DimensionsContext => ({
      compositionWidth: state.undoableState.compositionWidth,
      compositionHeight: state.undoableState.compositionHeight,
    }),
    [
      state.undoableState.compositionWidth,
      state.undoableState.compositionHeight,
    ],
  );

  const selectedItemsContext = useMemo(
    (): SelectedItemsContext => ({
      selectedItems: state.selectedItems,
    }),
    [state.selectedItems],
  );

  const assetsContext = useMemo(
    (): AssetsContext => ({
      assets: state.undoableState.assets,
    }),
    [state.undoableState.assets],
  );

  const assetStatusContext = useMemo(
    (): AssetStatusContext => ({
      assetStatus: state.assetStatus,
    }),
    [state.assetStatus],
  );

  const tracksContext = useMemo(
    (): TracksContext => ({
      tracks: state.undoableState.tracks,
    }),
    [state.undoableState.tracks],
  );

  const writeContext = useMemo(
    (): TimelineWriteOnlyContext => ({
      setState,
      undo,
      redo,
    }),
    [setState, undo, redo],
  );

  const canUseUndoStackContext = useMemo(
    (): CanUseUndoStackContext => ({
      canUndo,
      canRedo,
    }),
    [canUndo, canRedo],
  );

  const currentStateContext = useMemo(
    (): CurrentStateContext => ({
      state: imperativeState,
    }),
    [imperativeState],
  );

  const allItemsContext = useMemo(
    (): AllItemsContext => ({
      items: state.undoableState.items,
    }),
    [state.undoableState.items],
  );

  const textItemHoverPreviewContext = useMemo(
    (): TextItemHoverPreview | null => state.textItemHoverPreview,
    [state.textItemHoverPreview],
  );

  const renderingContext = useMemo(
    (): RenderingTask[] => state.renderingTasks,
    [state.renderingTasks],
  );

  const captionStateContext = useMemo(
    (): CaptioningTask[] => state.captioningTasks,
    [state.captioningTasks],
  );

  const itemsBeingTrimmedContext = useMemo(
    (): ItemBeingTrimmed[] => state.itemsBeingTrimmed,
    [state.itemsBeingTrimmed],
  );

  const activeTimelineSnapContext = useMemo(
    (): ActiveTimelineSnap => ({
      activeSnapPoint: state.activeSnapPoint,
    }),
    [state.activeSnapPoint],
  );

  // Why there is such a deeply nested context provider:
  // https://remotion.dev/docs/editor-starter/state-management#contexts
  return (
    <TimelineContext.Provider value={readContext}>
      <TimelineWriteOnlyContext.Provider value={writeContext}>
        <FpsContext.Provider value={fpsContext}>
          <DimensionsContext.Provider value={dimensionsContext}>
            <SelectedItemsContext.Provider value={selectedItemsContext}>
              <AssetsContext.Provider value={assetsContext}>
                <AssetStatusContext.Provider value={assetStatusContext}>
                  <TracksContext.Provider value={tracksContext}>
                    <FullStateContext.Provider value={state}>
                      <CanUseUndoStackContext.Provider
                        value={canUseUndoStackContext}
                      >
                        <CurrentStateContext.Provider
                          value={currentStateContext}
                        >
                          <AllItemsContext.Provider value={allItemsContext}>
                            <TextItemEditingContext.Provider
                              value={state.textItemEditing}
                            >
                              <TextItemHoverPreviewContext.Provider
                                value={textItemHoverPreviewContext}
                              >
                                <RenderingContext.Provider
                                  value={renderingContext}
                                >
                                  <CaptionStateContext.Provider
                                    value={captionStateContext}
                                  >
                                    <StateInitializedContext.Provider
                                      value={state.initialized}
                                    >
                                      <ItemsBeingTrimmedContext.Provider
                                        value={itemsBeingTrimmedContext}
                                      >
                                        <LoopContext.Provider
                                          value={state.loop}
                                        >
                                          <TimelineHeightContext.Provider
                                            value={state.timelineHeight}
                                          >
                                            <ActiveTimelineSnapContext.Provider
                                              value={activeTimelineSnapContext}
                                            >
                                              <EditModeProvider>
                                                <DragPreviewProvider>
                                                  <TimelineZoomProvider>
                                                    {children}
                                                  </TimelineZoomProvider>
                                                </DragPreviewProvider>
                                              </EditModeProvider>
                                            </ActiveTimelineSnapContext.Provider>
                                          </TimelineHeightContext.Provider>
                                        </LoopContext.Provider>
                                      </ItemsBeingTrimmedContext.Provider>
                                    </StateInitializedContext.Provider>
                                  </CaptionStateContext.Provider>
                                </RenderingContext.Provider>
                              </TextItemHoverPreviewContext.Provider>
                            </TextItemEditingContext.Provider>
                          </AllItemsContext.Provider>
                        </CurrentStateContext.Provider>
                      </CanUseUndoStackContext.Provider>
                    </FullStateContext.Provider>
                  </TracksContext.Provider>
                </AssetStatusContext.Provider>
              </AssetsContext.Provider>
            </SelectedItemsContext.Provider>
          </DimensionsContext.Provider>
        </FpsContext.Provider>
      </TimelineWriteOnlyContext.Provider>
    </TimelineContext.Provider>
  );
};
