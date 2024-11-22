/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
import { getAllOrganizationContent } from "@/app/api/services/search";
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
  const { OrganizationContentStore, UserStore } = useStore();

  const [state, setState] = useState({
    page: OrganizationContentStore.page,
    loading: OrganizationContentStore.loading,
    organizationContent: OrganizationContentStore.organizationContent,
    totalPages: OrganizationContentStore.totalPages,
    hasMore: OrganizationContentStore.hasMore,
    sortOrder: OrganizationContentStore.sortOrder,
    totalContentLength: OrganizationContentStore.totalContentLength,
    selectedIds: [] as number[],
    lastSelectedVideoIndex: null as number | null,
  });

  const observerRef = useRef<IntersectionObserver | null>(null);
  const updateState = (updates: Partial<typeof state>) =>
    setState((prev) => ({ ...prev, ...updates }));

  const lastAssetElementRef = useCallback(
    (node: HTMLDivElement) => {
      if (state.loading || !state.hasMore) return;
      if (observerRef.current) observerRef.current.disconnect();
      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          const newPage = state.page + 1;
          updateState({ page: newPage });
          OrganizationContentStore.setPage(newPage);
        }
      });
      if (node) observerRef.current.observe(node);
    },
    [state.loading, state.hasMore, state.page, OrganizationContentStore],
  );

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
      UserStore.fetchUser(
        () => {},
        () => {},
      );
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
    fetchAlbumsData().catch((err) =>
      console.error("Error fetching albums:", err),
    );
  }, [albumsFolderStore.selectedAlbumId, userOrganizationId]);

  useEffect(() => {
    if (state.page > 0 && userOrganizationId) {
      handleFetchContent(state.page);
    }
  }, [state.page, userOrganizationId]);

  const handleFetchContent = async (pageNumber: number) => {
    updateState({ loading: true });
    await getAllOrganizationContent(
      userOrganizationId,
      pageNumber,
      10,
      "new",
      (response) => {
        const { results , pagination } : any = response;
        updateState({
          organizationContent: [...state.organizationContent, ...results],
          totalPages: pagination.totalPages,
          hasMore: pageNumber < pagination.totalPages,
          totalContentLength: pagination.totalHits,
          loading: false,
        });
        OrganizationContentStore.appendOrganizationContent(results);
        OrganizationContentStore.setTotalPages(pagination.totalPages);
        OrganizationContentStore.setTotalContentLength(pagination.totalHits);
        OrganizationContentStore.setHasMore(pageNumber < pagination.totalPages);
        OrganizationContentStore.setLoading(false);
      },
      () => console.error("Failed to fetch content."),
    );
  };

  const handleSelectItem = (
    id: number,
    index: number,
    event: React.MouseEvent,
  ) => {
    if (event.shiftKey && state.lastSelectedVideoIndex !== null) {
      const start = Math.min(state.lastSelectedVideoIndex, index);
      const end = Math.max(state.lastSelectedVideoIndex, index);
      const rangeIds = state.organizationContent
        .slice(start, end + 1)
        .map((item) => item.file_id);
      updateState({
        selectedIds: [...new Set([...state.selectedIds, ...rangeIds])],
      });
    } else if (event.ctrlKey || event.metaKey) {
      const updatedSelectedIds = state.selectedIds.includes(id)
        ? state.selectedIds.filter((selectedId) => selectedId !== id)
        : [...state.selectedIds, id];
      updateState({
        selectedIds: updatedSelectedIds,
        lastSelectedVideoIndex: index,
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
              ? "My Content"
              : albumsFolderStore.selectedFolderName}
            <div className="text-base text-[#868686]">
              {!albumsFolderStore.selectedAlbumId
                ? albumsFolderStore?.albums?.length
                : albumsFolderStore?.albumsbyID?.map(
                    (item: any) => item.other_albums,
                  ).length}{" "}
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

        {state.loading && !state.organizationContent.length ? (
          <div className="text-center text-white text-lg">No data found.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {state.organizationContent.map((asset:any, index) => (
              <VideoItem
                key={asset.file_id}
                asset={asset}
                selectedIds={state.selectedIds}
                index={index}
                handleClick={(event:React.MouseEvent<HTMLButtonElement>) =>
                  handleSelectItem(asset.file_id, index, event)
                }
                ref={
                  index === state.organizationContent.length - 1
                    ? lastAssetElementRef
                    : null
                }
              />
            ))}
          </div>
        )}
      </div>
    </DndProvider>
  );
});

export default OrganizationUIComponent;
