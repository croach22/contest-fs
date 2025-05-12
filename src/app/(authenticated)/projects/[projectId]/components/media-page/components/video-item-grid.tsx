import React, { memo } from "react";
import { Asset } from "@/types/asset";
import VideoItemCheckbox from "@/components/video-item/video-item-checkbox";
import { ASSET_UPLOAD_STATUS } from "@/interfaces/common-enums";

interface VideoItemGridProps {
  sortedAssets: Asset[];
}

const VideoItemMemo = memo(VideoItemCheckbox);

export const VideoItemGrid: React.FC<VideoItemGridProps> = ({
  sortedAssets,
}) => {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-5">
      {sortedAssets.map((asset) => {
        if (asset === null) return null;

        return (
          <VideoItemMemo
            key={asset?.id}
            asset={asset}
            size="medium"
            status={
              asset?.upload_status == ASSET_UPLOAD_STATUS.COMPLETED
                ? "checked"
                : "indeterminate"
            }
          />
        );
      })}
    </div>
  );
};

export default VideoItemGrid;
