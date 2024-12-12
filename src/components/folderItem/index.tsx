/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState, useRef, useEffect } from "react";
import { useDrop } from "react-dnd";
import { Icon } from "@iconify/react";
import { FolderMoveIdProps } from "@/types/folder";
import { movePhotoData } from "@/app/api/services/photo";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import CustomDragLayer from "../customdragLayer";
import { useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";
import FileFolderActionModal from "../fileFolderActionModal";

const FolderItem = ({ folder, handleDeleteFolder }: any) => {
  const { toast } = useToast();
  const { session } = useSession();
  const [contextMenuOpen, setContextMenuOpen] = useState(false);
  const OrganizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );
  const userOrganizationId = OrganizationDetails.id;

  const [{ isOver, canDrop }, dropRef] = useDrop({
    accept: "video",
    drop: (item: FolderMoveIdProps) => {
      movePhotoData(
        userOrganizationId,
        folder.id,
        item.ids,
        () => {
          toast({
            title: "Success",
            description: "The file has been successfully moved.",
          });
          if (albumsFolderStore.selectedAlbumId) {
            albumsFolderStore.fetchSelectedFolderDetails(
              albumsFolderStore.selectedAlbumId,
            );
          }
        },
        () => {},
      );
    },
    hover: (item, monitor) => {
      if (!monitor.isOver({ shallow: true })) return;
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
      canDrop: monitor.canDrop(),
    }),
  });

  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current) {
      dropRef(ref.current);
    }
  }, [dropRef]);

  const { name, id } = folder;

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenuOpen(true);
  };

  return (
    <div
      className={`flex items-center justify-between max-w-[238px] max-h-[52px] w-full border border-[#F9F7F1] rounded-md px-4 py-2 text-base ${isOver && canDrop ? "bg-[#393939]" : ""}`}
      onDoubleClick={() => {
        albumsFolderStore.setSelectedAlbumId(folder.id);
        albumsFolderStore.setSelectedFolderId(folder.id);
        albumsFolderStore.setSelectedFolderName(name);
      }}
      onContextMenu={handleContextMenu}
      ref={ref}
    >
      <CustomDragLayer />
      <div className="flex gap-2 items-center cursor-pointer w-full">
        <Icon
          icon="material-symbols:folder-outline"
          className="h-5 w-5 text-white"
        />
        <div className="text-white text-sm truncate max-w-[3rem] sm:max-w-[6rem] md:max-w-[8rem] lg:max-w-[12rem] font-medium">
          {name}
        </div>
      </div>
      <DropdownMenu open={contextMenuOpen} onOpenChange={setContextMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Icon
            icon="entypo:dots-three-vertical"
            className="flex-shrink-0 cursor-pointer text-white text-base"
          />
        </DropdownMenuTrigger>
        <DropdownMenuContent className="text-white bg-black flex flex-col text-sm">
          <DropdownMenuItem
            className="flex items-center gap-2 px-3 py-2 rounded-md"
            onClick={() => {
              albumsFolderStore.setSelectedAlbumId(folder.id);
              albumsFolderStore.setSelectedFolderId(folder.id);
              albumsFolderStore.setSelectedFolderName(name);
            }}
          >
            <Icon
              icon="ic:baseline-open-in-full"
              className="text-white text-base"
            />
            Open
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <FileFolderActionModal folderId={folder.id} isRenameFolder />
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Dialog>
              <DialogTrigger className="flex items-center gap-2 px-3 py-2 rounded-md">
                <Icon icon="uiw:delete" className="text-white text-base" />
                Delete Folder
              </DialogTrigger>
              <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
                <DialogHeader>
                  <DialogTitle className="text-lg font-semibold mb-2">
                    Delete
                  </DialogTitle>
                </DialogHeader>
                <p className="mb-2 text-white">
                  Are you sure you want to delete this folder? This action
                  cannot be undone.
                </p>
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
                      className="bg-gray-100 text-black rounded-md py-2"
                      onClick={() => handleDeleteFolder(id)}
                    >
                      Delete
                    </Button>
                  </DialogClose>
                </div>
              </DialogContent>
            </Dialog>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export default FolderItem;
