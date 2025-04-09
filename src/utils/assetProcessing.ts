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
 * Returns the individual progress of an asset in percentage.
 */
export function getProcessingProgressPercent(
  status?: ASSET_UPLOAD_STATUS,
): number {
  return STATUS_PROGRESS_ORDER[status as ASSET_UPLOAD_STATUS] ?? 0;
}

/**
 * Returns the average progress of a set of assets based on fixed percentage progress.
 */
export function getAverageProcessingProgress(assets: Asset[]): number {
  if (!assets.length) return 0;

  const total = assets.reduce((sum, asset) => {
    return (
      sum +
      getProcessingProgressPercent(asset.upload_status as ASSET_UPLOAD_STATUS)
    );
  }, 0);

  return Math.round(total / assets.length);
}
