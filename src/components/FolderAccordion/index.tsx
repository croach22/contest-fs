"use client";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "../ui/accordion";
import { Icon } from "@iconify/react";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { Folder, FolderMoveIdProps } from "@/types/folder";
import { useDrop } from "react-dnd";
import { useToast } from "@/hooks/use-toast";
import React from "react";
import { useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";
import { headerDataStore } from "@/store/HeaderDataStore";

export const FolderAccordion: React.FC<{ folder: Folder; nested: boolean }> = ({
  folder,
  nested,
}) => {
  const { toast } = useToast();
  const { session } = useSession();

  const handleAccordionClick = (id: number, folderName: string) => {
    albumsFolderStore.setSelectedAlbumId(id);
    albumsFolderStore.setSelectedFolderName(folderName);
    albumsFolderStore.setSelectedFolderId(id);
  };

  const OrganizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );
  const userOrganizationId = OrganizationDetails.id;

  const [{ isOver, canDrop }, dropRef] = useDrop({
    accept: "fileFolderItem",
    drop: (item: FolderMoveIdProps, monitor) => {
      if (!monitor.isOver({ shallow: true }))
        albumsFolderStore.moveAlbumsAndPhotos(
          userOrganizationId,
          folder.id,
          item.folders,
          item.videos,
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
      isOver: monitor.isOver({ shallow: true }),
      canDrop: monitor.canDrop(),
    }),
  });

  // Directly attach dropRef to AccordionItem's ref
  const accordionItemRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (accordionItemRef.current) {
      dropRef(accordionItemRef.current);
    }
  }, [dropRef]);

  return (
    <Accordion
      type="multiple"
      className="w-full"
      defaultValue={[String(folder.id)]}
    >
      <AccordionItem
        value={String(folder.id)}
        className="w-full"
        ref={accordionItemRef}
      >
        <AccordionTrigger
          className={`flex items-center justify-between cursor-pointer ${
            nested ? "ml-0" : "mb-0"
          } py-2 px-2 hover:bg-[#393939] rounded-lg ${
            isOver && canDrop ? "bg-[#4B4B4B]" : ""
          }`}
          onClick={(e) => {
            e.stopPropagation();
            handleAccordionClick(folder.id, folder.name);
            headerDataStore.setSearchInput("");
          }}
        >
          <div className="flex items-center gap-2">
            <Icon
              icon="material-symbols:folder-outline"
              className="h-5 w-5 text-white"
            />
            <span className="text-white text-base truncate max-w-[3rem] sm:max-w-[6rem] md:max-w-[8rem] lg:max-w-[12rem]">
              {folder.name}
            </span>
          </div>
        </AccordionTrigger>
        {folder.other_albums && folder.other_albums.length > 0 && (
          <AccordionContent className="ml-4">
            <div className="pl-2">
              {renderFolders(folder.other_albums, true)}
            </div>
          </AccordionContent>
        )}
      </AccordionItem>
    </Accordion>
  );
};

// Render folders function
export const renderFolders = (folders: Folder[], nested = false) => {
  return folders?.map((folder) => (
    <FolderAccordion folder={folder} nested={nested} key={folder.id} />
  ));
};
