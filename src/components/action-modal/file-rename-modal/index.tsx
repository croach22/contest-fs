import React from "react";
import ActionModal from '..';
import { Album } from '@/types/album';
import { Folder } from '@/types/folder';

interface FolderRenameModalProps {
  folder: Album;
  setFolder: (folder: Folder) => void;
}

const FolderRenameModal = ({
  folder,
  setFolder,
}: FolderRenameModalProps) => {

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Renaming file');
    setFolder({ ...folder, name: folder.name });
  }

  return (
    <ActionModal title='Rename Folder' triggerText='Rename' placeholder='Folder Name' handleSubmit={handleSubmit} initialFileName={folder.name} />
  );
};

export default FolderRenameModal;