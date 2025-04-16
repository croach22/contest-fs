import { ASSET_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { Asset } from "@/types/asset";

const MAX_EXPECTED_TIME = 5 * 60 * 1_000; // 10 min

export function getAverageProcessingProgress(assets: Asset[]): number {
  if (!assets.length) return 0;

  const total = assets.reduce((sum, asset) => {
    return sum + getProcessingProgressPercent(asset);
  }, 0);

  return Math.floor(total / assets.length);
}

export function getProcessingTimeLeft(
  assets: Asset[],
  maxAssetTime: number = MAX_EXPECTED_TIME, // 600 000 ms
): number {
  if (!assets.length) return 0;

  // Remaining time for each asset = (1 – progress) × maxAssetTime
  let longest = 0;
  for (const asset of assets) {
    const progress = getProcessingProgressPercent(asset); // 0‑100
    const remaining = ((100 - progress) / 100) * maxAssetTime;
    longest = Math.max(longest, remaining);
  }
  
  return Math.round(longest / 1000);
}


function logEase01(ratio: number): number {
  return Math.log1p(ratio * (Math.E - 1)) / Math.log(Math.E);
}

export function getProcessingProgressPercent(asset: Asset): number {
  const status = asset.upload_status as ASSET_UPLOAD_STATUS;

  if (status === ASSET_UPLOAD_STATUS.COMPLETED) return 100;
  const elapsed = Date.now() - new Date(asset.created_time).getTime();
  const ratio = Math.min(Math.max(elapsed / MAX_EXPECTED_TIME, 0), 1);
  const eased0to1 = logEase01(ratio);
  const progress = Math.round(eased0to1 * 100);
  return Math.min(progress, 99); // safeguard against jitter
}