/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useEffect, useMemo, useState } from "react";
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
import { Button } from "@/components/ui/button";
import { LayoutGrid, List } from "lucide-react";
import { formatDate, formatFileSize } from "@/lib/utils";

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
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [lastSelectedAssetIndex, setLastSelectedAssetIndex] = useState<
    number | null
  >(null);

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

  const handleSelectAsset = (
    assetId: number,
    index: number,
    event: React.MouseEvent,
  ) => {
    setSelectedAssets((prev) => {
      const anchorIndex = lastSelectedAssetIndex ?? 0;
      if (event.shiftKey) {
        const start = Math.min(anchorIndex, index);
        const end = Math.max(anchorIndex, index);
        const rangeIds = sortedAssets
          .slice(start, end + 1)
          .map((asset) => asset.id);
        return Array.from(new Set([...prev, ...rangeIds]));
      }
      if (event.metaKey || event.ctrlKey) {
        return prev.includes(assetId)
          ? prev.filter((id) => id !== assetId)
          : [...prev, assetId];
      }
      return [assetId];
    });
    setLastSelectedAssetIndex(index);
  };

  const handleSelectAll = () => {
    const allIds = sortedAssets.map((asset) => asset.id);
    setSelectedAssets(allIds);
    setLastSelectedAssetIndex(
      sortedAssets.length ? sortedAssets.length - 1 : null,
    );
  };

  useEffect(() => {
    setLastSelectedAssetIndex(null);
  }, [folder?.id]);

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

  useEffect(() => {
    setLastSelectedAssetIndex(null);
  }, [folderFileSelectionState.sortOrder, sortedAssets.length]);

  if (!folder) return null;
  return (
    <div className="container mx-auto h-full bg-neutral-950 p-4 pb-12 overflow-y-auto segments-scrollbar">
      <div className="flex flex-col gap-4 lg:flex-row justify-between items-start lg:items-center mb-9">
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
          <div className="flex items-center gap-2 rounded-full bg-neutral-800 px-1 py-1">
            <Button
              variant="ghost"
              size="icon"
              className={`h-9 w-9 rounded-full ${viewMode === "list" ? "bg-neutral-700" : ""}`}
              onClick={() => setViewMode("list")}
              title="List view"
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={`h-9 w-9 rounded-full ${viewMode === "grid" ? "bg-neutral-700" : ""}`}
              onClick={() => setViewMode("grid")}
              title="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
          </div>
          <Button
            variant="outline"
            className="text-white border-neutral-600"
            onClick={handleSelectAll}
          >
            Select All
          </Button>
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

      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-4 gap-y-5">
          {sortedAssets.map((asset, index) => {
            if (asset === null) return;
            return (
              <VideoItemCheckbox
                asset={asset}
                size="small"
                key={asset.id}
                status={
                  selectedAssets.includes(asset.id) ? "checked" : "unchecked"
                }
                onClick={(event) => handleSelectAsset(asset.id, index, event)}
              />
            );
          })}
        </div>
      ) : (
        <div className="border border-neutral-800 rounded-md overflow-hidden">
          <div className="grid grid-cols-[48px,1fr,160px,140px] px-4 py-2 text-xs uppercase tracking-wide text-neutral-400 bg-neutral-900">
            <span></span>
            <span>Name</span>
            <span>Created</span>
            <span>Size</span>
          </div>
          <div className="divide-y divide-neutral-800">
            {sortedAssets.map((asset, index) => {
              const isSelected = selectedAssets.includes(asset.id);
              return (
                <button
                  key={asset.id}
                  className={`grid grid-cols-[48px,1fr,160px,140px] w-full text-left px-4 py-3 hover:bg-neutral-800 focus-visible:outline-none ${isSelected ? "bg-neutral-800" : "bg-neutral-900"}`}
                  onClick={(event) => handleSelectAsset(asset.id, index, event)}
                >
                  <span
                    className={`flex items-center justify-center size-6 rounded-md border ${isSelected ? "bg-green-500 border-green-500" : "border-neutral-700"}`}
                  >
                    {isSelected && (
                      <Icon icon="bi:check" className="text-black size-4" />
                    )}
                  </span>
                  <div className="text-white truncate">
                    {asset.display_name ?? asset.filename}
                  </div>
                  <div className="text-sm text-neutral-400">
                    {formatDate(asset.created_time)}
                  </div>
                  <div className="text-sm text-neutral-400">
                    {formatFileSize(asset.file_size_bytes)}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
