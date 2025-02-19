import React, { useState, useRef, useEffect } from "react";
import { useDrag, useDrop } from "react-dnd";
import { Icon } from "@iconify/react";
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
import { useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";
import { FolderItemProps, FolderMoveIdProps } from "@/types/folder";
import { usePathname, useRouter } from "next/navigation";
import FolderRenameModal from "../action-modal/folder-rename-modal";
import foldersService from "@/services/folders.service";
import revalidateCache from "@/app/actions";

const FolderItem: React.FC<FolderItemProps> = ({
  folder,
  setFolder,
  handleDeleteFolder,
  handleSelectFolder,
  selectedFolderIds,
  selectedFileIds,
  handleOnDrop,
  parentFolderId,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const { session } = useSession();
  const [contextMenuOpen, setContextMenuOpen] = useState(false);

  const OrganizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );
  const userOrganizationId = OrganizationDetails.id;

  const [{ isDragging }, dragRef, preview] = useDrag({
    type: "fileFolderItem",
    item: {
      videos: selectedFileIds,
      folders: selectedFolderIds.includes(folder.id)
        ? selectedFolderIds
        : [folder.id],
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const [{ isOver, canDrop }, dropRef] = useDrop({
    accept: "fileFolderItem",
    drop: (item: FolderMoveIdProps) => {
      if (item.folders.includes(folder.id)) {
        toast({
          title: "Error",
          description: "You cannot move a folder into itself.",
        });
        return;
      }
      foldersService
        .moveToFolder({
          organization_id: userOrganizationId,
          photo_ids: item.videos,
          album_ids: item.folders,
          destination_album_id: folder.id,
        })
        .then(
          () => {
            toast({
              title: "Success",
              description: "The file has been successfully moved.",
            });
            revalidateCache("/dashboard/" + folder.id);
            handleOnDrop(item);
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
      dragRef(ref.current);
    }
  }, [dropRef, dragRef]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const img = new window.Image();
      img.src =
        "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
      preview(img, { captureDraggingState: true });
    }
  }, [preview]);

  const { name, id } = folder;

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    setContextMenuOpen(true);
  };

  return (
    <div
      className={`flex items-center justify-between max-w-[238px] max-h-[52px] w-full border border-[#F9F7F1] rounded-md px-4 py-2 text-base ${isOver && canDrop ? "bg-[#393939]" : ""} ${selectedFolderIds?.includes(id) ? "opacity-50" : ""} ${
        isDragging ? "opacity-50" : ""
      }`}
      onDoubleClick={() => router.push(`${pathname}/${id}`)}
      onClick={handleSelectFolder}
      onContextMenu={handleContextMenu}
      ref={ref}
    >
      <div className="flex gap-2 items-center cursor-pointer w-full max-w-[calc(100%-16px)]">
        <Icon
          icon="material-symbols:folder-outline"
          className="min-h-5 min-w-5 text-white"
        />
        <div className="text-white text-sm truncate font-medium">{name}</div>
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
            className="flex items-center gap-2 px-3 py-2 rounded-md hover:!bg-[#393939]"
            onClick={() => {
              router.push(`${pathname}/${id}`);
            }}
          >
            <Icon
              icon="ic:baseline-open-in-full"
              className="text-white text-base"
            />
            Open
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <FolderRenameModal
              folder={folder}
              setFolder={setFolder}
              parentFolderId={parentFolderId}
            />
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Dialog>
              <DialogTrigger className="flex items-center gap-2 px-3 py-2 rounded-md hover:!bg-[#393939]">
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
