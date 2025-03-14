import React, { memo, useMemo } from "react";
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

const VideoItemMemo = memo(VideoItem)

const VideoItemList: React.FC<VideoItemGridProps> = ({
  sortedAssets,
  handleUpdateAsset,
  folderFileSelectionState,
  handleSelectItem,
  handleDeletePhoto,
}) => {
  console.info(`[ProjectMedia] VideoItemList Memo`, sortedAssets);
  return (
    <>
      {sortedAssets.map((asset, index) => {
        if (asset === null) return null;

        return (
          <VideoItemMemo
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
};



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
      <VideoItemList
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
