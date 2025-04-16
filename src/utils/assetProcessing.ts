import { ASSET_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { Asset } from "@/types/asset";

const STATUS_PROGRESS_ORDER: Record<ASSET_UPLOAD_STATUS, number> = {
  [ASSET_UPLOAD_STATUS.PENDING]: 0,
  [ASSET_UPLOAD_STATUS.FILE_SAVED]: 25,
  [ASSET_UPLOAD_STATUS.META_DATA_SAVED]: 50,
  [ASSET_UPLOAD_STATUS.TRANSCODINGS_SAVED]: 75,
  [ASSET_UPLOAD_STATUS.COMPLETED]: 100,
};



/**
 * Returns the average progress of a set of assets based on fixed percentage progress.
 */
export function getAverageProcessingProgress(assets: Asset[]): number {
  if (!assets.length) return 0;

  const total = assets.reduce((sum, asset) => {
    return (
      sum +
      getProcessingProgressPercent(asset)
    );
  }, 0);

  return Math.round(total / assets.length);
}

/**
 * Returns a heuristic estimate of the time left for processing based on the average progress.
 */
export function getTimeLeftForProcessing(
  averageProgress: number,
  totalTimeLeft: number,
): number {
  if (averageProgress === 0) return totalTimeLeft;

  // Assuming linear progress, estimate time left based on average progress
  const estimatedTimeLeft = (100 - averageProgress) * (totalTimeLeft / 100);
  return Math.round(estimatedTimeLeft);
}

/**
 * Returns a heuristic estimate of the status of processing per asset based on created_time and actual time.
 */
export function getProcessingProgressPercent(
  asset: Asset,
): number {
  const status = asset.upload_status as ASSET_UPLOAD_STATUS;
  // if status is 100, return 100
  if (status === ASSET_UPLOAD_STATUS.COMPLETED) return 100;
  const createdTime = new Date(asset.created_time).getTime();
  const currentTime = Date.now();
  const elapsedTime = currentTime - createdTime;
  const totalTime = 1000 * 60 * 10; // 10 minutes;
  const progress = ((elapsedTime / totalTime) * 100);
  const statusProgress = STATUS_PROGRESS_ORDER[status] ?? 0;
  const progressPercent = Math.min(statusProgress + progress, 99);
  return progressPercent;
}
