/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useMemo, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import Loader from "@/components/loader";
import VideoItem from "@/components/video-item";
import FolderItem from "@/components/folder-item";
import FileUploader from "@/components/file-uploader/fileUploader";
import CustomDragLayer from "@/components/customdragLayer";
import { Album } from '@/types/album';
import { Asset } from '@/types/asset';
import foldersService from '@/services/folders.service';
import { toast } from '@/hooks/use-toast';
import FolderCreateModal from '@/components/action-modal/folder-create-modal';
import assetsService from '@/services/assets.service';

interface DashboardClientProps {
  folder: Album;
}

export function DashboardClient({ folder: initialFolder }: Readonly<DashboardClientProps>) {
  const [folder, setFolder] = useState(initialFolder);
  const [loading, setLoading] = useState(false);
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [folderFileSelectionState, setFolderFileSelectionState] = useState({
    selectedFileIds: [] as number[],
    selectedFolderIds: [] as number[],
    lastSelectedFileIndex: null as number | null,
    lastSelectedFolderIndex: null as number | null,
    sortOrder: "newest" as "newest" | "oldest",
  });

  const handleSortChange = (order: "newest" | "oldest") => {
    setFolder(initialFolder)
    setLoading(false);
    setFolderFileSelectionState((prevState) => ({
      ...prevState,
      sortOrder: order,
    }));
  };

  
  const handleSelectItem = (
    id: number,
    index: number,
    event: React.MouseEvent,
    type: "video" | "folder" = "video",
  ) => {
    if (type === "video") {
      if (
        event.shiftKey &&
        folderFileSelectionState.lastSelectedFileIndex !== null
      ) {
        const start = Math.min(
          folderFileSelectionState.lastSelectedFileIndex,
          index,
        );
        const end = Math.max(
          folderFileSelectionState.lastSelectedFileIndex,
          index,
        );
        const currentContent = folder.photos || [];
        const rangeIds = currentContent
          .slice(start, end + 1)
          .map((item: any) => item.id);

        setFolderFileSelectionState((prevState) => ({
          ...prevState,
          selectedFileIds: [
            ...new Set([...prevState.selectedFileIds, ...rangeIds]),
          ],
        }));
      } else if (event.ctrlKey || event.metaKey) {
        setFolderFileSelectionState((prevState) => ({
          ...prevState,
          selectedFileIds: prevState.selectedFileIds.includes(id)
            ? prevState.selectedFileIds.filter(
                (selectedId) => selectedId !== id,
              )
            : [...prevState.selectedFileIds, id],
          lastSelectedFileIndex: index,
        }));
      } else {
        setFolderFileSelectionState((prevState) => ({
          ...prevState,
          selectedFileIds: [id],
          lastSelectedFileIndex: index,
          sortOrder: folderFileSelectionState.sortOrder,
        }));
      }
    } else if (type === "folder") {
      if (
        event.shiftKey &&
        folderFileSelectionState.lastSelectedFolderIndex !== null
      ) {
        const start = Math.min(
          folderFileSelectionState.lastSelectedFolderIndex,
          index,
        );
        const end = Math.max(
          folderFileSelectionState.lastSelectedFolderIndex,
          index,
        );
        const rangeFolderIds = folder.other_albums
          .slice(start, end + 1)
          .map((folder: any) => folder.id);

        setFolderFileSelectionState((prevState) => ({
          ...prevState,
          selectedFolderIds: [
            ...new Set([...prevState.selectedFolderIds, ...rangeFolderIds]),
          ],
        }));
      } else if (event.ctrlKey || event.metaKey) {
        setFolderFileSelectionState((prevState) => ({
          ...prevState,
          selectedFolderIds: prevState.selectedFolderIds.includes(id)
            ? prevState.selectedFolderIds.filter(
                (selectedId) => selectedId !== id,
              )
            : [...prevState.selectedFolderIds, id],
          lastSelectedFolderIndex: index,
        }));
      } else {
        setFolderFileSelectionState((prevState) => ({
          ...prevState,
          selectedFolderIds: [id],
          lastSelectedFolderIndex: index,
        }));
      }
    }
  };

  const handleDeleteFolder = async (folderId: number) => {
    const result = await foldersService.deleteFolder(folderId);
    if (result) {
      setFolder((prevFolder) => {
      const newFolder = { ...prevFolder };
      newFolder.other_albums = newFolder.other_albums.filter(
        (folder) => folder.id !== folderId,
        );
        return newFolder;
      });
      toast({
        variant: "default",
        title: "Success",
        description: "Folder deleted successfully",
      });
    } else {
      toast({
        variant: "destructive",
        title: "Error",
        description: "You do not have permissions to delete the folder",
      });
    }
  };

  const handleDeletePhoto = async (photoId: number) => {
    const result = await assetsService.deleteAsset(photoId);
    if (result) {
      setFolder((prevFolder) => {
        const newFolder = { ...prevFolder };
        newFolder.photos = newFolder.photos?.filter(
          (photo) => photo.id !== photoId,
        );
        return newFolder;
      });
      toast({
        variant: "default",
        title: "Success",
        description: "Photo deleted successfully",
      });
    } else {
      toast({
        variant: "destructive",
        title: "Error",
        description: "You do not have permissions to delete the photo",
      });
    }
  };

  const handleUpdateAsset = (asset: Asset) => {
    setFolder((prevFolder) => {
      const newFolder = { ...prevFolder };
      newFolder.photos = newFolder.photos?.map((photo) =>
        photo.id === asset.id ? asset : photo,
      );
      return newFolder;
    });
  };

  const refreshAlbum = async (timeout: number = 10_000) => {
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }

    refreshTimeoutRef.current = setTimeout(async () => {
      setLoading(true);
      const updatedFolder = await foldersService.getFolderById(folder.id);
      if (updatedFolder) setFolder(updatedFolder);
      setLoading(false);
    }, timeout);
  }

  const updateChildFolder = (folder: Album) => {
    setFolder((prevFolder) => {
      const newFolder = { ...prevFolder };
      newFolder.other_albums = newFolder.other_albums.map((childFolder) =>
        childFolder.id === folder.id ? folder : childFolder,
      );
      return newFolder;
    });
  }

  const onChildFolderCreate = (folder: Album) => {
    setFolder((prevFolder) => {
      const newFolder = { ...prevFolder };
      newFolder.other_albums = [...newFolder.other_albums, folder];
      return newFolder;
    });
  }

  const sortedAssets = useMemo(() => {
    const assets  = folder.photos || [];
    return assets.sort((a, b) => {
      const timeA = Date.parse(a?.created_time);
      const timeB = Date.parse(b?.created_time);

      return folderFileSelectionState.sortOrder === "newest"
        ? timeB - timeA
        : timeA - timeB;
    });
  }, [folder.photos, folderFileSelectionState.sortOrder]);

  // TODO: Add an useEffect for the uploads to appear in the folder

  return (
    <div className="container mx-auto bg-black">
      <div className="flex justify-between items-center mb-9">
        <CustomDragLayer />
        <h1 className="text-white lg:text-2xl text-2xl font-medium flex gap-4 items-center">
          {folder.name.length > 20 ? `${folder.name.slice(0, 20)}...` : folder.name}
          <div className="text-base text-[#868686]">
            {`${folder.photos?.length ?? 0} total ${(folder.photos ?? []).length < 2 ? "item" : "items"}`}
          </div>
        </h1>
        <div className="relative flex w-max items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Icon
                icon="flowbite:bars-from-left-outline"
                className="text-3xl cursor-pointer text-white"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-40 bg-black text-white">
              <DropdownMenuLabel>Sort By</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                onClick={() => handleSortChange("newest")}
                checked={folderFileSelectionState.sortOrder === "newest"}
              >
                Newest to Oldest
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                onClick={() => handleSortChange("oldest")}
                checked={folderFileSelectionState.sortOrder === "oldest"}
              >
                Oldest to Newest
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <FileUploader onUpload={() => refreshAlbum()} folder={folder} />
        </div>
      </div>

      {/* Folder Section */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-9">
        {loading ? (
          <div className="flex justify-center items-center col-span-full">
            <Loader />
          </div>
        ) : (folder.other_albums.map((folder: any, index: number) => (
              <FolderItem
                key={folder.id}
                folder={folder}
                setFolder={updateChildFolder}
                handleDeleteFolder={handleDeleteFolder}
                handleOnDrop={() => refreshAlbum(0)}
                handleSelectFolder={(
                  event: React.MouseEvent<HTMLButtonElement>,
                ) => handleSelectItem(folder.id, index, event, "folder")}
                selectedFolderIds={folderFileSelectionState.selectedFolderIds}
                selectedFileIds={folderFileSelectionState.selectedFileIds}
              />
            ))
        )}
        <FolderCreateModal 
          isBgColor 
          onCreated={onChildFolderCreate}
          parentFolderId={folder.id}
          userId={folder.user_id} 
          organizationId={folder.organization_id} 
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 gap-y-5">
          {sortedAssets.map((asset: any, index: number) => {
            if (asset === null) return;
            return (
              <VideoItem
                key={asset?.id}
                asset={asset}
                setAsset={handleUpdateAsset}
                selectedFileIds={folderFileSelectionState.selectedFileIds}
                handleClick={(event: React.MouseEvent<HTMLButtonElement>) =>
                  handleSelectItem(asset.id, index, event, "video")
                }
                handleDelete={() => handleDeletePhoto(asset.id)}
                selectedFolderIds={folderFileSelectionState.selectedFolderIds}
              />
            );
          })}
        </div>
    </div>
  );
}
