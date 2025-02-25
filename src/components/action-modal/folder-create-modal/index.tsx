import React from "react";
import ActionModal from "..";
import foldersService from "@/services/folders.service";
import { toast } from "@/hooks/use-toast";
import { Album } from "@/types/album";

interface FolderCreateModalProps {
  isBgColor?: boolean;
  onCreated: (folder: Album) => void;
  organizationId: string;
  userId: number;
  parentFolderId?: number;
}

const FolderCreateModal = ({
  isBgColor,
  onCreated,
  organizationId,
  userId,
  parentFolderId,
}: FolderCreateModalProps) => {
  const handleSubmit = async (name: string) => {
    foldersService
      .createFolder({
        name,
        organization_id: organizationId,
        user_id: userId,
        parent_album_id: parentFolderId,
      })
      .then((data) => {
        if (data) {
          onCreated(data);
        } else {
          toast({
            title: "Error",
            description: "Failed to create folder",
          });
        }
      });
  };

  return (
    <ActionModal
      title="Create Folder"
      triggerText="Create new folder"
      placeholder="Create Name"
      handleSubmit={handleSubmit}
      creating
      isBgColor={isBgColor}
    />
  );
};

export default FolderCreateModal;
