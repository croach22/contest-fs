import React from "react";
import ActionModal from "..";
import { Album } from "@/types/album";
import foldersService from "@/services/folders.service";

interface FolderRenameModalProps {
  folder: Album;
  setFolder: (folder: Album) => void;
  parentFolderId: number | null;
}

const FolderRenameModal = ({
  folder,
  setFolder,
  parentFolderId,
}: FolderRenameModalProps) => {
  const handleSubmit = async (name: string) => {
    const updatedFolder = await foldersService.updateFolder(folder.id, {
      id: folder.id,
      parent_album_id: parentFolderId,
      name,
    });
    if (!updatedFolder) return;
    setFolder(updatedFolder);
  };

  return (
    <ActionModal
      title="Rename Folder"
      triggerText="Rename"
      placeholder="Folder Name"
      handleSubmit={handleSubmit}
      initialFileName={folder.name}
    />
  );
};

export default FolderRenameModal;
