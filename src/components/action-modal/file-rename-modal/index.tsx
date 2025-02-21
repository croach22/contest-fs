import React from "react";
import ActionModal from "..";
import { Asset } from "@/types/asset";
import assetsService from "@/services/assets.service";
import { toast } from "@/hooks/use-toast";

interface FileRenameModalProps {
  asset: Asset;
  setAsset: (asset: Asset) => void;
  organizationId: string;
}

const FileRenameModal = ({
  asset,
  setAsset,
  organizationId,
}: FileRenameModalProps) => {
  const handleSubmit = async (name: string) => {
    await assetsService.updateAsset(asset.id, {
      display_name: name,
      album_id: asset.album_id,
      organization_id: organizationId,
    });
    toast({
      title: "Success",
      description: "File renamed successfully",
    });
    setAsset({ ...asset, display_name: name });
  };

  return (
    <ActionModal
      title="Rename File"
      triggerText="Rename"
      placeholder="File Name"
      handleSubmit={handleSubmit}
      initialFileName={asset.display_name ?? asset.filename}
    />
  );
};

export default FileRenameModal;
