import {
  Asset,
  ASSET_PROCESSING_STATUSES,
  ASSET_UPLOAD_STATUS,
} from "@/types/asset";
import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { getVideoDetails } from "@/app/api/services/photo";

interface UseAssetStatusPollingProps {
  processingStatuses?: string[];
  pollingInterval?: number;
  onAssetCompleted?: (assetId: number, updatedAsset: Asset) => void;
}

interface PollingAsset {
  asset: Asset;
  intervalRef: NodeJS.Timeout | null;
  deleted: boolean;
}

// Create a stable instance that persists across re-renders
const globalPollingState = {
  /**
   * Map <AssetID,Asset>
   */
  pollingAssets: new Map<number, PollingAsset>(),

  /**
   * Intervals <IntervalNumber, NodeJS.Timeout>
   */
  intervals: new Map<number, NodeJS.Timeout>(),

  /**
   * Asset Id number set.
   * @type {Set<number>}
   */
  processingBatch: new Set<number>(),

  /**
   * NodeJS.Timeout | null
   */
  batchInterval: null as NodeJS.Timeout | null,
};

export const useAssetStatusPolling = ({
  processingStatuses = [
    ASSET_UPLOAD_STATUS.PENDING,
    ASSET_UPLOAD_STATUS.META_DATA_SAVED,
    ASSET_UPLOAD_STATUS.TRANSCODINGS_SAVED,
  ],
  pollingInterval = 30_000,
  onAssetCompleted,
}: UseAssetStatusPollingProps) => {
  const mountedRef = useRef(false);
  const initRef = useRef(false);

  // Only keep state for values that need to trigger UI updates
  const [completedCount, setCompletedCount] = useState(0);
  const [pooledCount, setPooledCount] = useState(0);

  // Memoize the processing statuses array to maintain referential equality
  const memoizedProcessingStatuses = useMemo(
    () => processingStatuses,
    [processingStatuses],
  );

  // Cleanup function with stable reference
  const cleanup = useCallback(() => {
    if (!mountedRef.current) return;

    if (globalPollingState.batchInterval) {
      clearInterval(globalPollingState.batchInterval);
      globalPollingState.batchInterval = null;
    }
    globalPollingState.intervals.forEach((interval) => clearInterval(interval));
    globalPollingState.intervals.clear();
    globalPollingState.pollingAssets.clear();
    globalPollingState.processingBatch.clear();
  }, []);

  // Reset function with stable reference
  const resetPool = useCallback(() => {
    // Mark all assets as deleted instead of clearing
    globalPollingState.pollingAssets.forEach((pollingAsset, assetId) => {
      globalPollingState.pollingAssets.set(assetId, {
        ...pollingAsset,
        deleted: true,
      });
    });

    if (globalPollingState.batchInterval) {
      clearInterval(globalPollingState.batchInterval);
      globalPollingState.batchInterval = null;
    }
    globalPollingState.intervals.forEach((interval) => clearInterval(interval));
    globalPollingState.intervals.clear();
    globalPollingState.processingBatch.clear();

    if (mountedRef.current) {
      setCompletedCount(0);
      setPooledCount(0);
    }
  }, []);

  // Remove asset from pool with stable reference
  const removeAssetFromPool = useCallback((assetId: number) => {
    if (!mountedRef.current) return;

    try {
      // Clear interval if exists
      const interval = globalPollingState.intervals.get(assetId);
      if (interval) {
        clearInterval(interval);
        globalPollingState.intervals.delete(assetId);
      }

      // Mark asset as deleted if exists
      const pollingAsset = globalPollingState.pollingAssets.get(assetId);
      if (pollingAsset) {
        globalPollingState.pollingAssets.set(assetId, {
          ...pollingAsset,
          deleted: true,
        });
      }

      // Remove from processing batch
      globalPollingState.processingBatch.delete(assetId);

      // Update pooled count safely
      setPooledCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error(`Error removing asset ${assetId} from pool:`, error);
      // Attempt cleanup even if error occurs
      globalPollingState.intervals.delete(assetId);
      globalPollingState.processingBatch.delete(assetId);
    }
  }, []);

  // Update asset with stable reference
  const updateAsset = useCallback(
    (assetId: number, updatedAsset: Asset) => {
      console.info(`update asset ${assetId} updated`);

      if (!mountedRef.current) return;

      const currentAsset = globalPollingState.pollingAssets.get(assetId);
      if (currentAsset) {
        globalPollingState.pollingAssets.set(assetId, {
          ...currentAsset,
          asset: updatedAsset,
        });
      }

      if (updatedAsset.upload_status === "COMPLETED") {
        setCompletedCount((prev) => prev + 1);
        if (onAssetCompleted) {
          onAssetCompleted(assetId, updatedAsset);
        }
        removeAssetFromPool(assetId);
      }
    },
    [onAssetCompleted, removeAssetFromPool],
  );

  // const handleVideoDetailsSuccess = useCallback((assetId: number, data: any) => {
  //   if (!mountedRef.current) return;
  //
  //   console.info(`[useAssetStatusPolling] handleVideoDetailsSuccess: ${assetId}`, data);
  //   updateAsset(assetId, data);
  // }, [updateAsset]);
  //
  // const handleVideoDetailsFailure = useCallback((errorMessage?: string, assetId?: number) => {
  //   if (!mountedRef.current) return;
  //
  //   console.error(`[useAssetStatusPolling] handleVideoDetailsFailure: `, errorMessage);
  //   if (assetId) {
  //     removeAssetFromPool(assetId);
  //   }
  // }, [removeAssetFromPool]);

  // Process batch with stable reference
  const processBatch = useCallback(async () => {
    console.info("[USTP] Processing batch.");

    if (!mountedRef.current) return;

    const batchPromises: Promise<void>[] = [];
    const currentBatch = new Set(globalPollingState.processingBatch);
    const activePolls = currentBatch.size;

    console.debug(
      `[USTP] searching for completed assets inside the polling queue...`,
    );

    for (const assetId of currentBatch) {
      const pollingAsset = globalPollingState.pollingAssets.get(assetId);
      if (!pollingAsset || pollingAsset.deleted) continue;

      const { asset } = pollingAsset;

      if (asset.upload_status === "COMPLETED") {
        console.debug(
          `[USTP] > removing completed asset id=${asset.id}`,
          asset.upload_status,
        );
        removeAssetFromPool(assetId);
        continue;
      }

      console.debug(
        `[USTP] > check for valid upload status`,
        asset.upload_status,
      );
      if (!memoizedProcessingStatuses.includes(asset.upload_status)) continue;

      console.debug(
        `[USTP] > creating Promise/resolve/reject, for async asset processing: id=`,
        asset.id,
      );

      const promise = new Promise<void>(async (resolve) => {
        try {
          const assetDeleted = pollingAsset.deleted || false;

          // If the asset was deleted during polling, skip further processing
          if (assetDeleted) {
            console.debug(
              `[USTP] Asset ${asset.id} was deleted during polling, skipping further processing`,
            );
            removeAssetFromPool(asset.id);
            return asset.id;
          }

          await getVideoDetails(
            asset.id,
            (response) => {
              console.info(
                `[USTP] getVideoDetails: success > response=`,
                response,
              );

              if (!mountedRef.current || !response?.data) return;
              updateAsset(response.data.id, response.data);
            },
            (errorMessage) => {
              console.error(`[USTP] getVideoDetails: error`, errorMessage);

              if (!mountedRef.current) return;

              // Check if the asset still exists in the polling queue
              const currentPollingAsset = globalPollingState.pollingAssets.get(
                asset.id,
              );
              if (!currentPollingAsset || currentPollingAsset.deleted) {
                // assetDeleted = true;
                return;
              }

              // If we get here and the asset still exists, remove it from polling
              // console.info(`[USTP] Asset ${asset.id} appears to be deleted or inaccessible, removing from polling queue`);
              // removeAssetFromPool(asset.id);
            },
          );
        } catch (error) {
          console.error(
            `[USTP] processBatch: Error while invoking getVideoDetails`,
            error,
          );

          if (mountedRef.current) {
            // removeAssetFromPool(asset.id);
            console.log(`supressed remove`);
          }
        } finally {
          resolve();
        }

        if (activePolls > 0) {
          batchPromises.push(promise);
        }
      });
    }

    await Promise.all(batchPromises);
  }, [memoizedProcessingStatuses, removeAssetFromPool, updateAsset]);

  // Setup polling with stable reference
  const setupAssetPolling = useCallback(
    (assetId: number, asset: Asset) => {
      /**
       * @type {Set<number>}
       */
      const gpb = globalPollingState.processingBatch;
      console.info(
        `[USTP] setupAssetPolling: check if its part of the global already! id=${assetId}`,
        asset,
      );

      // already included, skip.
      if (globalPollingState.intervals.has(assetId)) return;
      // if (gpb.has(assetId) && gpb.get(assetId)?.asset.upload_status !== "COMPLETED") return;

      // when completed removed from the pooling queue.
      if (asset.upload_status === "COMPLETED") {
        removeAssetFromPool(assetId);
        return;
      }
      if (gpb.has(assetId)) {
      }
      // asset has valid status > adding to the pooling/memo.
      if (memoizedProcessingStatuses.includes(asset.upload_status)) {
        gpb.add(assetId);
      }
    },
    [memoizedProcessingStatuses, removeAssetFromPool],
  );

  // Add asset to pool with stable reference
  const addAssetToPool = useCallback(
    (asset: Asset) => {
      console.info(`[USTP] addAssetToPool: ${asset.id}`, { asset });

      if (!asset) return;

      if (!ASSET_PROCESSING_STATUSES.includes(asset.upload_status)) return;

      // protect against bad input
      if (!asset || globalPollingState.pollingAssets.has(asset.id)) return;

      // create a new asset queue object and add it, update count.
      const newAsset = {
        asset,
        intervalRef: null,
        deleted: false,
      };

      globalPollingState.pollingAssets.set(asset.id, newAsset);
      setPooledCount((prev) => prev + 1);

      // initialize only once.
      if (mountedRef.current && initRef.current) {
        setupAssetPolling(asset.id, asset);
      }
    },
    [setupAssetPolling],
  );

  // Main polling effect with stable dependencies
  useEffect(() => {
    // references, hard fix for re-rendering related to legacy code.
    mountedRef.current = true;
    initRef.current = true;

    // Set up polling for existing assets
    for (const [
      assetId,
      pollingAsset,
    ] of globalPollingState.pollingAssets.entries()) {
      setupAssetPolling(assetId, pollingAsset.asset);
    }

    // Check if there are no assets or if all assets are marked as deleted
    const hasNoAssets = globalPollingState.pollingAssets.size === 0;
    const allAssetsDeleted = Array.from(
      globalPollingState.pollingAssets.values(),
    ).every((asset) => asset.deleted);

    if (hasNoAssets || allAssetsDeleted) {
      console.debug(
        `[USTP] useEffect > No active assets to poll (empty: ${hasNoAssets}, all deleted: ${allAssetsDeleted}), skipping polling interval setup`,
      );
      return;
    }

    // Set up the batch processing interval if not already set
    if (!globalPollingState.batchInterval) {
      globalPollingState.batchInterval = setInterval(
        processBatch,
        pollingInterval,
      );
    }

    // clean references / avoid leaks
    return () => {
      mountedRef.current = false;
      initRef.current = false;
    };
  }, [setupAssetPolling, processBatch, pollingInterval]);

  return {
    cleanup,
    addAssetToPool,
    removeAssetFromPool,
    clearPool: resetPool,
    pollingAssets: globalPollingState.pollingAssets,
    completedCount,
    pooledCount,
  };
};
