import React from "react";
import ActionModal from '..';
import { Asset } from '@/types/asset';

interface FileRenameModalProps {
  asset: Asset;
  setAsset: (asset: Asset) => void;
}

const FileRenameModal = ({
  asset,
  setAsset,
}: FileRenameModalProps) => {

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Renaming file');
    setAsset({ ...asset, display_name: asset.display_name });
  }

  return (
    <ActionModal title='Rename File' triggerText='Rename' placeholder='File Name' handleSubmit={handleSubmit} initialFileName={asset.display_name ?? ''} />
  );
};

export default FileRenameModal;