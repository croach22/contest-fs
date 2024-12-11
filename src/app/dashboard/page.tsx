/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useStore } from "@/context/StoreContext";
import Loader from "@/components/loader";
import { observer } from "mobx-react-lite";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import VideoItem from "@/components/videoItem/page";
import FolderItem from "@/components/folderItem";
import FileFolderActionModal from "@/components/fileFolderActionModal";
import FileUploader from "@/components/file-uploader/fileUploader";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";
import { useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";
import { headerDataStore } from "@/store/HeaderDataStore";
import { videoDetailsHeaderDataStore } from "@/store/VideoDetailsHeaderDataStore";

const OrganizationUIComponent: React.FC = observer(() => {
  const { UserStore } = useStore();
  const { session } = useSession();
  const OrganizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );
  const [state, setState] = useState({
    selectedIds: [] as number[],
    lastSelectedIndex: null as number | null,
    sortOrder: "newest" as "newest" | "oldest",
  });
  const userOrganizationId = OrganizationDetails.id;
  const handleDeleteFolder = async (folderId: number) => {
    albumsFolderStore.deleteAlbum(
      folderId,
      userOrganizationId,
      () => {
        albumsFolderStore.fetchAlbums(userOrganizationId);
        albumsFolderStore.fetchSelectedFolderDetails(
          albumsFolderStore.selectedAlbumId,
        );
      },
      () => {},
    );
  };

  useEffect(() => {
    if (albumsFolderStore?.albums) {
      albumsFolderStore.setSelectedAlbumId(albumsFolderStore?.albums[0]?.id);
      albumsFolderStore.fetchSelectedFolderDetails(
        albumsFolderStore.selectedAlbumId,
      );
    }
    headerDataStore.setSearchInput("");
    videoDetailsHeaderDataStore.setVideoDetailsSearchInputValue("");
  }, []);

  useEffect(() => {
    if (!UserStore.user) {
      UserStore.fetchUser(
        () => {},
        () => {},
      );
    }
  }, [UserStore.user]);

  useEffect(() => {
    const fetchAlbumsData = async () => {
      if (!albumsFolderStore.selectedAlbumId) {
        await albumsFolderStore.fetchAlbums(userOrganizationId);
      }
      const albumId =
        albumsFolderStore.selectedAlbumId || albumsFolderStore?.albums?.[0]?.id;
      if (albumId) {
        await albumsFolderStore.fetchSelectedFolderDetails(albumId);
      }
    };

    fetchAlbumsData()
      .then(() => {
        setState((prevState) => ({
          ...prevState,
          selectedIds: [],
          lastSelectedIndex: null,
        }));
      })
      .catch((err) => console.error("Error fetching albums:", err));
  }, [albumsFolderStore.selectedAlbumId, userOrganizationId]);

  const getSortedAssets = () => {
    const activeAlbumId =
      albumsFolderStore.selectedAlbumId || albumsFolderStore?.albums?.[0]?.id;
    const assets =
      albumsFolderStore?.selectedAlbumDetails?.flatMap((item: any) =>
        item?.id === activeAlbumId ? item?.photos || [] : [],
      ) || [];

    return assets.sort((a: any, b: any) => {
      const timeA = Date.parse(a?.created_time);
      const timeB = Date.parse(b?.created_time);

      return state.sortOrder === "newest" ? timeB - timeA : timeA - timeB;
    });
  };

  const sortedAssets = getSortedAssets();

  const handleSortChange = (order: "newest" | "oldest") => {
    setState((prevState) => ({
      ...prevState,
      sortOrder: order,
    }));
  };

  const handleSelectItem = (
    id: number,
    index: number,
    event: React.MouseEvent,
  ) => {
    if (event.shiftKey && state.lastSelectedIndex !== null) {
      const start = Math.min(state.lastSelectedIndex, index);
      const end = Math.max(state.lastSelectedIndex, index);
      const currentContent = albumsFolderStore.selectedAlbumId
        ? albumsFolderStore?.selectedAlbumDetails?.flatMap(
            (item: any) => item?.photos || [],
          )
        : albumsFolderStore?.albums?.flatMap(
            (folder: any) => folder?.photos || [],
          );
      const rangeIds = currentContent
        .slice(start, end + 1)
        .map((item: any) => item.id);

      setState((prevState) => ({
        ...prevState,
        selectedIds: [...new Set([...prevState.selectedIds, ...rangeIds])],
      }));
    } else if (event.ctrlKey || event.metaKey) {
      setState((prevState) => ({
        ...prevState,
        selectedIds: prevState.selectedIds.includes(id)
          ? prevState.selectedIds.filter((selectedId) => selectedId !== id)
          : [...prevState.selectedIds, id],
        lastSelectedIndex: index,
      }));
    } else {
      setState({
        selectedIds: [id],
        lastSelectedIndex: index,
        sortOrder: state.sortOrder,
      });
    }
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="container mx-auto bg-black">
        <div className="flex justify-between items-center mb-9">
          <h1 className="text-white lg:text-2xl text-2xl font-medium flex gap-4 items-center">
            {!albumsFolderStore.selectedAlbumId ||
            !albumsFolderStore.selectedFolderId
              ? albumsFolderStore?.albums?.[0]?.name
              : albumsFolderStore.selectedFolderName}
            <div className="text-base text-[#868686]">
              {`${albumsFolderStore.totalLengthCount || 0} total ${albumsFolderStore.totalLengthCount < 2 ? "item" : "items"}`}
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
                  checked={state.sortOrder === "newest"}
                >
                  Newest to Oldest
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem
                  onClick={() => handleSortChange("oldest")}
                  checked={state.sortOrder === "oldest"}
                >
                  Oldest to Newest
                </DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <FileUploader />
          </div>
        </div>

        {/* Folder Section */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-9">
          {albumsFolderStore.loading &&
          albumsFolderStore.tempFileUploadLoading ? (
            <div className="flex justify-center items-center col-span-full">
              <Loader />
            </div>
          ) : albumsFolderStore.selectedAlbumId ? (
            albumsFolderStore?.selectedAlbumDetails?.map((item: any) =>
              item.other_albums.map((folder: any) => (
                <FolderItem
                  key={folder.id}
                  folder={folder}
                  handleDeleteFolder={handleDeleteFolder}
                />
              )),
            )
          ) : (
            albumsFolderStore?.albums[0]?.other_albums?.map((folder: any) => (
              <FolderItem
                key={folder.id}
                folder={folder}
                handleDeleteFolder={handleDeleteFolder}
              />
            ))
          )}
          <FileFolderActionModal isCreateFolder isBgColor />
        </div>

        {albumsFolderStore.loading &&
        albumsFolderStore.tempFileUploadLoading ? (
          <div className="text-center text-white text-lg">No data found.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 gap-y-5">
            {sortedAssets.map((asset: any, index: number) => {
              if (asset === null) return;
              return (
                <VideoItem
                  key={asset?.id}
                  asset={asset}
                  selectedIds={state.selectedIds}
                  handleClick={(event: React.MouseEvent<HTMLButtonElement>) =>
                    handleSelectItem(asset.id, index, event)
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </DndProvider>
  );
});

export default OrganizationUIComponent;
