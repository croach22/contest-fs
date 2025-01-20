import React from "react";
import ActionModal from '..';
import { Album } from '@/types/album';
import foldersService from '@/services/folders.service';

interface FolderRenameModalProps {
  folder: Album;
  setFolder: (folder: Album) => void;
}

const FolderRenameModal = ({
  folder,
  setFolder,
}: FolderRenameModalProps) => {

  const handleSubmit = async (name: string) => {
    const updatedFolder = await foldersService.updateFolder(folder.id, {
      id: folder.id,
      name,
    });
    if (!updatedFolder) return;
    setFolder(updatedFolder);
  }

  return (
    <ActionModal title='Rename Folder' triggerText='Rename' placeholder='Folder Name' handleSubmit={handleSubmit} initialFileName={folder.name} />
  );
};

export default FolderRenameModal;