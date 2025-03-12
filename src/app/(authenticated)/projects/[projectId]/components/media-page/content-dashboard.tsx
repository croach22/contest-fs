/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useMemo, useState } from "react";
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
import { Album } from "@/types/album";
import { useUploadContext } from "@/context/upload.context";
import Link from "next/link";
import VideoItemCheckbox from "@/components/video-item/video-item-checkbox";
import FolderItem from "@/components/folder-item/new-folder-item";

interface ContentDashboardProps {
  folder: Album;
  setFolder: (folder: Album) => void;
  selectedAssets: number[];
  setSelectedAssets: (
    assets: number[] | ((prev: number[]) => number[]),
  ) => void;
}

export default function ContentDashboard({
  folder,
  setFolder,
  selectedAssets,
  setSelectedAssets,
}: Readonly<ContentDashboardProps>) {
  const [loading, setLoading] = useState(false);

  const { uploads } = useUploadContext();

  const [folderFileSelectionState, setFolderFileSelectionState] = useState({
    sortOrder: "newest" as "newest" | "oldest",
  });

  const handleSortChange = (order: "newest" | "oldest") => {
    setLoading(true);
    setLoading(false);
    setFolderFileSelectionState((prevState) => ({
      ...prevState,
      sortOrder: order,
    }));
  };

  const handleSelectAsset = (assetId: number) => {
    setSelectedAssets((prev) => {
      if (prev.includes(assetId)) {
        return prev.filter((id) => id !== assetId);
      }
      return [...prev, assetId];
    });
  };

  const sortedAssets = useMemo(() => {
    if (!folder) return [];
    const assets = folder.photos || [];
    // Add slice because MobX observable array is not a real array
    const fullAssets = assets.slice();
    return fullAssets.sort((a, b) => {
      const timeA = Date.parse(a?.created_time);
      const timeB = Date.parse(b?.created_time);

      return folderFileSelectionState.sortOrder === "newest"
        ? timeB - timeA
        : timeA - timeB;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [folder, folderFileSelectionState.sortOrder, uploads]);

  if (!folder) return null;
  return (
    <div className="container mx-auto h-full bg-neutral-950 p-4 pb-12 overflow-y-auto segments-scrollbar">
      <div className="flex justify-between items-center mb-9">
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
        </div>
      </div>

      {/* Folder Section */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-9">
        {loading ? (
          <div className="flex justify-center items-center col-span-full">
            <Loader />
          </div>
        ) : (
          folder.other_albums.map((childFolder) => (
            <FolderItem
              key={childFolder.id}
              folder={childFolder}
              onClick={() => setFolder(childFolder)}
            />
          ))
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-4 gap-y-5">
        {sortedAssets.map((asset) => {
          if (asset === null) return;
          return (
            <VideoItemCheckbox
              asset={asset}
              size="small"
              key={asset.id}
              status={
                selectedAssets.includes(asset.id) ? "checked" : "unchecked"
              }
              onClick={() => handleSelectAsset(asset.id)}
            />
          );
        })}
      </div>
    </div>
  );
}
