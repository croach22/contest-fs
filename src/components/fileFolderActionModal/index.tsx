import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Icon } from "@iconify/react";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { useStore } from "@/context/StoreContext";
import { useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";
import { Album } from "@/types/album";

interface fileFolderActionModalProps {
  isCreateFolder?: boolean;
  isBgColor?: boolean;
  folderId?: number;
  isRenameFolder?: boolean;
  isRenameFile?: boolean;
}

const FileFolderActionModal = ({
  isCreateFolder = false,
  isBgColor = false,
  folderId,
  isRenameFolder = false,
  isRenameFile = false,
}: fileFolderActionModalProps) => {
  const [fileName, setFileName] = useState<string>("");
  const { UserStore } = useStore();
  const { session } = useSession();
  const OrganizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );

  const useOrganizationId = OrganizationDetails.id;
  const userData = UserStore.user;

  useEffect(() => {
    if (isRenameFolder || isRenameFile) {
      let existingName = "";

      if (!isRenameFile) {
        const folder = !albumsFolderStore.selectedAlbumId
          ? albumsFolderStore?.albums[0]?.other_albums?.find(
              (item) => item.id === folderId,
            )
          : albumsFolderStore.selectedAlbumDetails[0]?.other_albums?.find(
              (item: Album) => item.id === folderId,
            );
        if (folder) existingName = folder.name || "";
      } else {
        const folder = albumsFolderStore?.selectedAlbumDetails[0].photos.find(
          (album: Album) => album.id === folderId,
        );
        if (folder)
          existingName = folder.display_name
            ? folder.display_name
            : folder.filename || "";
      }
      setFileName(existingName);
    }
  }, [folderId, isRenameFolder, isRenameFile]);

  const handleSubmitFile = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fileName) {
      alert("Filename should not be blank");
      return;
    }

    if (
      isCreateFolder &&
      userData &&
      !folderId &&
      !isRenameFolder &&
      !isRenameFile
    ) {
      const createAlbumRequestData = {
        name: fileName,
        organization_id: useOrganizationId,
        user_id: userData?.id,
        parent_album_id: albumsFolderStore.selectedAlbumId
          ? albumsFolderStore.selectedAlbumId
          : albumsFolderStore?.albums?.[0]?.id,
      };

      albumsFolderStore.createAlbum(
        createAlbumRequestData,
        useOrganizationId,
        () => {
          albumsFolderStore.fetchSelectedFolderDetails(
            albumsFolderStore.selectedAlbumId || userData?.id,
          );
          albumsFolderStore.fetchAlbums(useOrganizationId);
          setFileName("");
        },
        () => {
          setFileName("");
        },
      );
    } else if (isRenameFolder && !isRenameFile) {
      const updateAlbumObject = !albumsFolderStore.selectedAlbumId
        ? albumsFolderStore?.albums[0]?.other_albums?.find(
            (folder) => folder.id === folderId,
          )
        : albumsFolderStore.selectedAlbumDetails[0].other_albums?.find(
            (item: Album) => item.id === folderId,
          );
      if (!updateAlbumObject) return;

      const updateAlbumRequestData = {
        id: updateAlbumObject.id,
        name: fileName,
        event_id: updateAlbumObject.event_id,
        user_id: updateAlbumObject.user_id,
        organization_id: updateAlbumObject.organization_id,
        parent_album_id: !albumsFolderStore.selectedAlbumId
          ? albumsFolderStore?.albums[0]?.id
          : albumsFolderStore.selectedAlbumDetails[0].id,
        child_albums: updateAlbumObject?.child_albums || [],
      };

      albumsFolderStore.updateAlbum(
        updateAlbumRequestData,
        () => {
          setFileName("");
          const fetchData = async () => {
            if (!albumsFolderStore.selectedAlbumId) {
              await albumsFolderStore.fetchAlbums(useOrganizationId);
            } else {
              await albumsFolderStore.fetchSelectedFolderDetails(
                albumsFolderStore.selectedAlbumId,
              );
            }
          };
          fetchData();
        },
        () => {
          setFileName("");
        },
      );
    } else if (isRenameFile) {
      const updatePhotoAlbumData = {
        album_id: albumsFolderStore.selectedAlbumId
          ? albumsFolderStore.selectedAlbumId
          : albumsFolderStore?.albums?.[0]?.id,
        organization_id: useOrganizationId,
        display_name: fileName,
      };
      if (!folderId) return;
      albumsFolderStore.updatePhotoAlbum(
        updatePhotoAlbumData,
        folderId,
        () => {
          setFileName("");
          const fetchData = async () => {
            if (!albumsFolderStore.selectedAlbumId) {
              await albumsFolderStore.fetchAlbums(useOrganizationId);
            } else {
              await albumsFolderStore.fetchSelectedFolderDetails(
                albumsFolderStore.selectedAlbumId,
              );
            }
          };
          fetchData();
        },
        () => {
          setFileName("");
        },
      );
    }
  };

  return (
    <Dialog>
      <DialogTrigger
        asChild
        className={`hover:bg-[#393939] rounded-md p-2 ${isBgColor ? "bg-[#393939]" : ""}`}
      >
        <div className="flex items-center cursor-pointer">
          <Icon
            icon={isCreateFolder ? "mdi:plus" : "cil:pencil"}
            className="h-5 w-5 text-white mr-2 !font-extrabold"
          />
          <span className="text-white text-sm">
            {isCreateFolder
              ? "Create New Folder"
              : isRenameFile
                ? "Rename File"
                : "Rename Folder"}
          </span>
        </div>
      </DialogTrigger>
      <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
        <DialogHeader>
          <DialogTitle className="text-left text-xl font-semibold mb-4">
            {isCreateFolder
              ? "Create New Folder"
              : isRenameFile
                ? "Rename File"
                : "Rename Folder"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmitFile}>
          <div className="mb-6">
            <input
              type="text"
              placeholder={
                isCreateFolder
                  ? "Create New Folder"
                  : isRenameFile
                    ? "Rename File"
                    : "Rename Folder"
              }
              name="fileName"
              className="w-full bg-black text-white p-2 rounded border-[#9B9B9B] border focus:outline-none"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button
                variant="ghost"
                className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
              >
                Cancel
              </Button>
            </DialogClose>
            <DialogClose asChild>
              <Button
                className="bg-white text-black rounded-md py-2"
                type="submit"
              >
                Continue
              </Button>
            </DialogClose>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default FileFolderActionModal;
