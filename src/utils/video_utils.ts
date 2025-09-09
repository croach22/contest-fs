import { ASSET_UPLOAD_STATUS } from "@/interfaces/common-enums";

export function getAssetProcessingProgress(
  status: ASSET_UPLOAD_STATUS,
): number {
  const statusOrder: Record<ASSET_UPLOAD_STATUS, number> = {
    PENDING: 0,
    FILE_SAVED: 25,
    META_DATA_SAVED: 50,
    TRANSCODINGS_SAVED: 75,
    GEMINI_FILE_ACTIVE: 85,
    COMPLETED: 100,
  };

  return statusOrder[status] ?? 0;
}
