import React from "react";
import ActionModal from '..';

interface FolderCreateModalProps {
  isBgColor?: boolean;
  onCreated: () => void;
}

const FolderCreateModal = ({
  isBgColor,
  onCreated,
}: FolderCreateModalProps) => {

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Renaming file');
    onCreated();
  }

  return (
    <ActionModal title='Create Folder' triggerText='Create new folder' placeholder='Create Name' handleSubmit={handleSubmit} creating isBgColor={isBgColor} />
  );
};

export default FolderCreateModal;