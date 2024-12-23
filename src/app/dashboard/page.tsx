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
import { useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";
import { headerDataStore } from "@/store/HeaderDataStore";
import { videoDetailsHeaderDataStore } from "@/store/VideoDetailsHeaderDataStore";
import CustomDragLayer from "@/components/customdragLayer";
import useDrivePicker from "react-google-drive-picker";
import { Button } from "@/components/ui/button";

const OrganizationUIComponent: React.FC = observer(() => {
  const { UserStore } = useStore();
  const { session } = useSession();
  const OrganizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );
  const [openPicker] = useDrivePicker();
  const [folderFileSelectionState, setFolderFileSelectionState] = useState({
    selectedFileIds: [] as number[],
    selectedFolderIds: [] as number[],
    lastSelectedFileIndex: null as number | null,
    lastSelectedFolderIndex: null as number | null,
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
      albumsFolderStore.fetchSelectedFolderDetails(
        albumsFolderStore.selectedAlbumId,
      );
    }
    headerDataStore.setSearchInput("");
    videoDetailsHeaderDataStore.setVideoDetailsSearchInputValue("");
  }, [albumsFolderStore.selectedAlbumId]);

  useEffect(() => {
    if (!UserStore.user) {
      UserStore.fetchUser(
        () => {},
        () => {},
      );
    }
  }, [UserStore.user, userOrganizationId]);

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
        setFolderFileSelectionState((prevState) => ({
          ...prevState,
          selectedFileIds: [],
          selectedFolderIds: [],
          lastSelectedFileIndex: null,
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

      return folderFileSelectionState.sortOrder === "newest"
        ? timeB - timeA
        : timeA - timeB;
    });
  };
  const sortedAssets = getSortedAssets();

  const handleSortChange = (order: "newest" | "oldest") => {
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
        const rangeFolderIds = albumsFolderStore?.albums?.[0]?.other_albums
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

  const handleOpenPicker = () => {
    openPicker({
      clientId:
        "441858908973-9k1uuf13dlogl82oj9ictkcpfnpff75t.apps.googleusercontent.com",
      developerKey: "AIzaSyCwPI9IHHjqpsFQBZIGMDsihgpFX_vwwQs",
      viewId: "DOCS_VIDEOS",
      token:
        "ya29.a0ARW5m74y19IPsnOWwcntQ3GHngEwCLluAzul_3hK5LvGmCB3JAomROzzgrG82mz3PfY7H3GRrFcxC8c_EubDX6_a0TD3hgldsJXvWCE21YYAzzeu3twdTx5jQu7brMAdg_cfyh0pk7Pcd_hdHwh-9SPca-C-2ARUG6VF1RIpaCgYKAfoSARMSFQHGX2MisgCCvs7tytiHHNdQct54Xg0175",
      showUploadView: true,
      showUploadFolders: true,
      supportDrives: true,
      multiselect: true,
      callbackFunction: (data) => {
        if (data.action === "cancel") {
          console.log("User clicked cancel/close button");
        }
        console.log(data, "data");
      },
    });
  };

  return (
    <div className="container mx-auto bg-black">
      <div className="flex justify-between items-center mb-9">
        <CustomDragLayer />
        <h1 className="text-white lg:text-2xl text-2xl font-medium flex gap-4 items-center">
          {!albumsFolderStore.selectedAlbumId ||
          !albumsFolderStore.selectedFolderId
            ? albumsFolderStore?.albums?.[0]?.name
            : albumsFolderStore.selectedFolderName.length > 20
              ? `${albumsFolderStore.selectedFolderName.slice(0, 20)}...`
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
          <FileUploader />
          <Button
            className="border text-white rounded-md px-[16px] !py-[7px] flex gap-2 items-center"
            onClick={() => handleOpenPicker()}
          >
            Upload From Google
          </Button>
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
            item.other_albums.map((folder: any, index: number) => (
              <FolderItem
                key={folder.id}
                folder={folder}
                handleDeleteFolder={handleDeleteFolder}
                handleSelectFolder={(
                  event: React.MouseEvent<HTMLButtonElement>,
                ) => handleSelectItem(folder.id, index, event, "folder")}
                selectedFolderIds={folderFileSelectionState.selectedFolderIds}
                selectedFileIds={folderFileSelectionState.selectedFileIds}
              />
            )),
          )
        ) : (
          albumsFolderStore?.albums[0]?.other_albums?.map(
            (folder: any, index: number) => (
              <FolderItem
                key={folder.id}
                folder={folder}
                handleDeleteFolder={handleDeleteFolder}
                handleSelectFolder={(
                  event: React.MouseEvent<HTMLButtonElement>,
                ) => handleSelectItem(folder.id, index, event, "folder")}
                selectedFolderIds={folderFileSelectionState.selectedFolderIds}
                selectedFileIds={folderFileSelectionState.selectedFileIds}
              />
            ),
          )
        )}
        <FileFolderActionModal isCreateFolder isBgColor />
      </div>

      {albumsFolderStore.loading && albumsFolderStore.tempFileUploadLoading ? (
        <div className="text-center text-white text-lg">No data found.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 gap-y-5">
          {sortedAssets.map((asset: any, index: number) => {
            if (asset === null) return;
            return (
              <VideoItem
                key={asset?.id}
                asset={asset}
                selectedFileIds={folderFileSelectionState.selectedFileIds}
                handleClick={(event: React.MouseEvent<HTMLButtonElement>) =>
                  handleSelectItem(asset.id, index, event, "video")
                }
                selectedFolderIds={folderFileSelectionState.selectedFolderIds}
              />
            );
          })}
        </div>
      )}
    </div>
  );
});

export default OrganizationUIComponent;
