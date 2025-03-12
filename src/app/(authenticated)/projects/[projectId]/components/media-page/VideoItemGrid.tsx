import React from "react";
import VideoItem from "@/components/video-item";

interface VideoItemGridProps {
  sortedAssets: any[];
  handleUpdateAsset: (asset: any) => void;
  folderFileSelectionState: {
    selectedFileIds: any[];
    selectedFolderIds: any[];
  };
  handleSelectItem: (id: any, index: number, event: React.MouseEvent<HTMLButtonElement>, type: string) => void;
  handleDeletePhoto: (id: any) => void;
}

const VideoItemGrid: React.FC<VideoItemGridProps> = ({
  sortedAssets,
  handleUpdateAsset,
  folderFileSelectionState,
  handleSelectItem,
  handleDeletePhoto,
}) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 gap-y-5">
      {sortedAssets.map((asset, index) => {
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
    </div>
  );
};

export default VideoItemGrid; 