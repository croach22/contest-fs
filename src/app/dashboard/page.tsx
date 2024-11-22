/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, {
  useEffect,
  useMemo,
  useState,
} from "react";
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
import CreateFolder from "@/components/createFolder";
import { Album } from "../api/services/album";
import FileUploader from "@/components/file-uploader/fileUploader";
import { DndProvider } from "react-dnd";
import { HTML5Backend } from "react-dnd-html5-backend";

const OrganizationUIComponent: React.FC = observer(() => {
  const { UserStore } = useStore();

  const [state, setState] = useState({
    selectedIds: [] as number[],
    lastSelectedIndex: null as number | null,
  });

  const handleDeleteFolder = async (folderId: number) => {
    albumsFolderStore.deleteAlbum(
      folderId,
      UserStore.user?.user_organizations[0].organization_id,
      () => {
        albumsFolderStore.fetchAlbums(
          UserStore.user?.user_organizations[0].organization_id,
        );
        albumsFolderStore.fetchAlbumsbyId(albumsFolderStore.selectedAlbumId);
      },
      () => {},
    );
  };

  useEffect(() => {
    if (!UserStore.user) {
      UserStore.fetchUser(() => {}, () => {});
    }
  }, [UserStore.user]);

  const userOrganizationId = useMemo(
    () => UserStore.user?.user_organizations[0]?.organization_id,
    [UserStore.user],
  );

  useEffect(() => {
    const fetchAlbumsData = async () => {
      if (!albumsFolderStore.selectedAlbumId) {
        await albumsFolderStore.fetchAlbums(userOrganizationId);
      } else {
        await albumsFolderStore.fetchAlbumsbyId(
          albumsFolderStore.selectedAlbumId,
        );
      }
    };
    fetchAlbumsData().then(() => {
      setState((prevState) => ({
        ...prevState,
        selectedIds: [],
        lastSelectedIndex: null,
      }));
    }).catch((err) =>
      console.error("Error fetching albums:", err),
    );
  }, [albumsFolderStore.selectedAlbumId, userOrganizationId]);

  const handleSelectItem = (
    id: number,
    index: number,
    event: React.MouseEvent,
  ) => {
    if (event.shiftKey && state.lastSelectedIndex !== null) {
      const start = Math.min(state.lastSelectedIndex, index);
      const end = Math.max(state.lastSelectedIndex, index);
      const currentContent = albumsFolderStore.selectedAlbumId
        ? albumsFolderStore?.albumsbyID?.flatMap((item: any) => item?.photos || [])
        : albumsFolderStore?.albums?.flatMap((folder: any) => folder?.photos || []);
      const rangeIds = currentContent.slice(start, end + 1).map((item: any) => item.id);
      setState((prevState) => ({
        ...prevState,
        selectedIds: [...new Set([...prevState.selectedIds, ...rangeIds])],
      }));
    } else if (event.ctrlKey || event.metaKey) {
      setState((prevState) => ({
        selectedIds: prevState.selectedIds.includes(id)
          ? prevState.selectedIds.filter((selectedId) => selectedId !== id)
          : [...prevState.selectedIds, id],
        lastSelectedIndex: index,
      }));
    } else {
      setState({ selectedIds: [id], lastSelectedIndex: index });
    }
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="container mx-auto bg-black">
        <div className="flex justify-between items-center mb-9">
          <h1 className="text-white lg:text-2xl text-2xl font-medium flex gap-4 items-center">
            {!albumsFolderStore.selectedAlbumId ||
            !albumsFolderStore.selectedFolderId
              ? "My Content"
              : albumsFolderStore.selectedFolderName}
            <div className="text-base text-[#868686]">
              {!albumsFolderStore.selectedAlbumId
                ? albumsFolderStore?.albums?.length
                : albumsFolderStore?.albumsbyID?.flatMap(
                    (item: any) => item.other_albums || [],
                  ).length} {" "}
              total items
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
              <DropdownMenuContent className="w-56 bg-black text-white">
                <DropdownMenuLabel>Filter</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem>All Content</DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem>Photos</DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem>Videos</DropdownMenuCheckboxItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Sort By</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuCheckboxItem>
                  Newest to Oldest
                </DropdownMenuCheckboxItem>
                <DropdownMenuCheckboxItem>
                  Oldest to Newest
                </DropdownMenuCheckboxItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <FileUploader />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-9">
          {albumsFolderStore.loading ? (
            <div className="flex justify-center items-center col-span-full">
              <Loader />
            </div>
          ) : albumsFolderStore.selectedAlbumId ? (
            albumsFolderStore?.albumsbyID?.map((item: any) =>
              item.other_albums.map((folder: Album) => (
                <FolderItem
                  key={folder.id}
                  folder={folder}
                  handleDeleteFolder={handleDeleteFolder}
                />
              )),
            )
          ) : (
            albumsFolderStore?.albums?.map((folder) => (
              <FolderItem
                key={folder.id}
                folder={folder}
                handleDeleteFolder={handleDeleteFolder}
              />
            ))
          )}
          <CreateFolder isNew={true} isBgColor={true} isRename={false} />
        </div>

        {albumsFolderStore.loading ? (
          <div className="text-center text-white text-lg">No data found.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {albumsFolderStore.selectedAlbumId
              ? albumsFolderStore?.albumsbyID?.flatMap((item: any) =>
                  item?.photos?.map((asset: any, index: number) => (
                    <VideoItem
                      key={asset.id}
                      asset={asset}
                      selectedIds={state.selectedIds}
                      index={index}
                      handleClick={(event: React.MouseEvent<HTMLButtonElement>) =>
                        handleSelectItem(asset.id, index, event)
                      }
                    />
                  )),
                )
              : albumsFolderStore?.albums?.flatMap((folder: any) =>
                  folder?.photos?.map((asset: any, index: number) => (
                    <VideoItem
                      key={asset.id}
                      asset={asset}
                      selectedIds={state.selectedIds}
                      index={index}
                      handleClick={(event: React.MouseEvent<HTMLButtonElement>) =>
                        handleSelectItem(asset.id, index, event)
                      }
                    />
                  )),
                )}
          </div>
        )}
      </div>
    </DndProvider>
  );
});

export default OrganizationUIComponent;
