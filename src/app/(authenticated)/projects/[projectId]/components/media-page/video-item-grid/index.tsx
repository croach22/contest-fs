import React from "react";
import VideoItem from "@/components/video-item";
import { Asset } from "@/types/asset";

interface VideoItemGridProps {
  sortedAssets: Asset[];
  handleUpdateAsset: (asset: Asset) => void;
  folderFileSelectionState: {
    selectedFileIds: number[];
    selectedFolderIds: number[];
  };
  handleSelectItem: (
    id: number,
    index: number,
    event: React.MouseEvent<HTMLButtonElement>,
    type: string,
  ) => void;
  handleDeletePhoto: (id: number) => void;
}

const VideoItemList: React.FC<VideoItemGridProps> = ({
  sortedAssets,
  handleUpdateAsset,
  folderFileSelectionState,
  handleSelectItem,
  handleDeletePhoto,
}) => (
  <>
    {sortedAssets.map((asset, index) => {
      console.log(`[VideoItemGrid] - ${index}`);
      if (asset === null) return null;

      return (
        <VideoItem
          key={asset?.id}
          asset={asset}
          setAsset={handleUpdateAsset}
          selectedFileIds={folderFileSelectionState.selectedFileIds}
          handleClick={(event: React.MouseEvent<HTMLButtonElement>) =>
            handleSelectItem(asset.id, index, event, "video")
          }
          handleDelete={() => handleDeletePhoto(asset.id)}
          selectedFolderIds={folderFileSelectionState.selectedFolderIds}
        />
      );
    })}
  </>
);

const VideoItemListMemo = React.memo(VideoItemList);

export const VideoItemGrid: React.FC<VideoItemGridProps> = ({
  sortedAssets,
  handleUpdateAsset,
  folderFileSelectionState,
  handleSelectItem,
  handleDeletePhoto,
}) => {
  console.log(`[VideoItemGrid] Render: ${sortedAssets.length}`);
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 gap-y-5">
      <VideoItemListMemo
        sortedAssets={sortedAssets}
        handleUpdateAsset={handleUpdateAsset}
        folderFileSelectionState={folderFileSelectionState}
        handleSelectItem={handleSelectItem}
        handleDeletePhoto={handleDeletePhoto}
      />
    </div>
  );
};

export default VideoItemGrid;
