/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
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
import { Album } from "@/types/album";
import { Asset } from "@/types/asset";
import foldersService from "@/services/folders.service";
import { toast } from "@/hooks/use-toast";
import FolderCreateModal from "@/components/action-modal/folder-create-modal";
import assetsService from "@/services/assets.service";
import { useUploadContext } from "@/context/upload.context";
import {
  VISIBLE_FILE_STATUSES,
  FILE_UPLOAD_STATUS,
} from "@/interfaces/common-enums";
import { observer } from "mobx-react-lite";
import { useStore } from "@/context/StoreContext";
import Link from "next/link";
import { SortOrder } from "@/enums/sort-order";

interface DashboardClientProps {
  folder: Album;
}

export const DashboardClient: React.FC<DashboardClientProps> = observer(
  ({ folder: initialFolder }) => {
    const [loading, setLoading] = useState(false);
    const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const { uploads, hiddenUploadIds, setHiddenUploadIds, setVisible } =
      useUploadContext();
    const { FoldersStore } = useStore();
    const { selectedFolder: folder, setSelectedFolder: setFolder } =
      FoldersStore;

    useEffect(() => {
      setFolder(initialFolder);
    }, [initialFolder, setFolder]);

    useEffect(() => {
      setVisible(true);
    }, [setVisible]);

    const [folderFileSelectionState, setFolderFileSelectionState] = useState({
      selectedFileIds: [] as number[],
      selectedFolderIds: [] as number[],
      lastSelectedFileIndex: null as number | null,
      lastSelectedFolderIndex: null as number | null,
      sortOrder: "new" as SortOrder,
    });

    const handleSortChange = (order: SortOrder) => {
      setLoading(true);
      setFolder(initialFolder);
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
      if (!folder) return;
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
      if (!folder) return;
      const result = await foldersService.deleteFolder(folderId);
      if (result) {
        const updatedChilds = folder.other_albums.filter(
          (folder) => folder.id !== folderId,
        );
        setFolder({
          ...folder,
          other_albums: updatedChilds,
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

    const handleDeletePhoto = (photoId: number): Promise<void> => {
      if (!folder) return Promise.resolve();

      return assetsService
        .deleteAsset(photoId)
        .then(({ error, status }) => {
          if (error) {
            if (status === 409) {
              toast({
                variant: "destructive",
                title: "Error",
                description:
                  "This asset is used in at least one project, please remove it from the project first",
              });
            } else {
              toast({
                variant: "destructive",
                title: "Error",
                description: "You do not have permissions to delete the photo",
              });
            }
            return;
          }

          const updatedPhotos = folder.photos?.filter(
            (photo) => photo.id !== photoId,
          );

          setFolder({
            ...folder,
            photos: updatedPhotos,
          });

          toast({
            variant: "default",
            title: "Success",
            description: "Photo deleted successfully",
          });
        })
        .catch(() => {
          toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to delete the photo",
          });
        });
    };

    const handleUpdateAsset = (asset: Asset) => {
      if (!folder?.photos) return;
      const updatedPhotos = folder.photos.map((p) =>
        p.id === asset.id ? asset : p,
      );
      setFolder({
        ...folder,
        photos: updatedPhotos,
      });
    };

    const refreshAlbum = async (timeout: number = 10_000) => {
      if (!folder) return;
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }

      refreshTimeoutRef.current = setTimeout(async () => {
        // get completed uploads and mark them as hidden
        const completedUploads = uploads.filter(
          (upload) => upload.status === FILE_UPLOAD_STATUS.COMPLETED,
        );
        const hiddenUploads = completedUploads.map((upload) => upload.id);
        setHiddenUploadIds(hiddenUploads);
        const updatedFolder = await foldersService.getFolderById(folder.id);
        if (updatedFolder) setFolder(updatedFolder);
      }, timeout);
    };

    const onUpload = async () => {
      setLoading(true);
      if (!folder) return;
      await refreshAlbum();
      setLoading(false);
    };

    const updateChildFolder = (childFolder: Album) => {
      if (!folder) return;
      const updatedChilds = folder.other_albums.map((otherFolder) =>
        otherFolder.id === childFolder.id ? childFolder : otherFolder,
      );

      setFolder({
        ...folder,
        other_albums: updatedChilds,
      });
    };

    const onChildFolderCreate = (childFolder: Album) => {
      if (!folder) return;
      const updatedChilds = [...folder.other_albums, childFolder];
      setFolder({
        ...folder,
        other_albums: updatedChilds,
      });
    };

    const sortedAssets = useMemo(() => {
      if (!folder) return [];
      const assets = folder.photos || [];
      // Add slice because MobX observable array is not a real array
      const uploadAssets = uploads
        .filter(
          (upload) =>
            upload.asset.album_id === folder.id &&
            VISIBLE_FILE_STATUSES.includes(upload.status) &&
            !hiddenUploadIds.includes(upload.id),
        )
        .map((upload) => upload.asset);
      const fullAssets = [...assets.slice(), ...uploadAssets];
      return fullAssets.sort((a, b) => {
        if (folderFileSelectionState.sortOrder === "a-z") {
          return (a.display_name ?? a.filename).localeCompare(
            b.display_name ?? b.filename,
          );
        } else if (folderFileSelectionState.sortOrder === "z-a") {
          return (b.display_name ?? b.filename).localeCompare(
            a.display_name ?? a.filename,
          );
        }
        const timeA = Date.parse(a?.created_time);
        const timeB = Date.parse(b?.created_time);

        return folderFileSelectionState.sortOrder === "new"
          ? timeB - timeA
          : timeA - timeB;
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [folder, folderFileSelectionState.sortOrder, uploads]);

    if (!folder) return null;
    return (
      <div className="container mx-auto h-full p-4 pb-12 overflow-y-auto segments-scrollbar">
        <div className="flex justify-between items-center mb-9">
          <CustomDragLayer />
          <div className="flex gap-4 items-center">
            {folder.parent_album_id && (
              <Link href={`/dashboard/${folder.parent_album_id}`}>
                <Icon
                  icon="ri:arrow-left-s-line"
                  className="h-5 w-5 text-white"
                />
              </Link>
            )}
            <h1 className="text-white lg:text-2xl text-2xl font-medium flex gap-4 items-center">
              {folder.name.length > 20
                ? `${folder.name.slice(0, 20)}...`
                : folder.name}
              <div className="text-base text-[#868686]">
                {`${folder.photos?.length ?? 0} total ${(folder.photos ?? []).length < 2 ? "item" : "items"}`}
              </div>
            </h1>
          </div>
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
                  onClick={() => handleSortChange("new")}
                  checked={folderFileSelectionState.sortOrder === "new"}
                >
                  Newest to Oldest
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  onClick={() => handleSortChange("old")}
                  checked={folderFileSelectionState.sortOrder === "old"}
                >
                  Oldest to Newest
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  onClick={() => handleSortChange("a-z")}
                  checked={folderFileSelectionState.sortOrder === "a-z"}
                >
                  A-Z
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  onClick={() => handleSortChange("z-a")}
                  checked={folderFileSelectionState.sortOrder === "z-a"}
                >
                  Z-A
                </DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <FileUploader onUpload={onUpload} folder={folder} />
          </div>
        </div>

        {/* Folder Section */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-9">
          {loading ? (
            <div className="flex justify-center items-center col-span-full">
              <Loader />
            </div>
          ) : (
            folder.other_albums.map((childFolder, index: number) => (
              <FolderItem
                key={childFolder.id}
                folder={childFolder}
                parentFolderId={folder.id}
                setFolder={updateChildFolder}
                handleDeleteFolder={handleDeleteFolder}
                handleOnDrop={() => refreshAlbum(0)}
                handleSelectFolder={(
                  event: React.MouseEvent<HTMLButtonElement>,
                ) => handleSelectItem(childFolder.id, index, event, "folder")}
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
          {sortedAssets.map((asset, index) => {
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
  },
);
