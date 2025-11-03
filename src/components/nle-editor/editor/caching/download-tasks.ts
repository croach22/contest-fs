import { EditorStarterAsset } from "../assets/assets";

export type AssetDownloadTask = {
  type: "downloading";
  id: string;
  bytesRemaining: number;
  totalSize: number;
};

export const getDownloadTasks = ({
  downloadProgresses,
  assets,
  localUrls,
}: {
  downloadProgresses: Record<string, number | null>;
  assets: Record<string, EditorStarterAsset>;
  localUrls: Record<string, string>;
}): AssetDownloadTask | null => {
  const bytesRemaining = Object.keys(assets)
    .map((assetId): number => {
      if (localUrls[assetId]) {
        return 0;
      }
      const asset = assets[assetId];
      if (asset.type === "caption") {
        return 0;
      }
      const value = downloadProgresses[assetId];
      const sizeNumber = Number(asset.size);
      const safeSize = Number.isFinite(sizeNumber) ? sizeNumber : 0;
      if (value === null || value === undefined) {
        return safeSize;
      }

      return safeSize - value;
    })
    .reduce((acc, bytes) => acc + bytes, 0);

  if (bytesRemaining === 0) {
    return null;
  }

  const totalSize = Object.keys(assets)
    .map((assetId) => {
      const sizeNumber = Number(assets[assetId].size);
      return Number.isFinite(sizeNumber) ? sizeNumber : 0;
    })
    .reduce((acc, size) => acc + size, 0);

  return {
    type: "downloading",
    id: "downloading",
    bytesRemaining,
    totalSize,
  };
};
