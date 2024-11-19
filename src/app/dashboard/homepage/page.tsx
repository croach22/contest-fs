/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import React, { ReactEventHandler, useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { getAllOrganizationContent } from "@/app/api/services/search";
import { useStore } from "@/context/StoreContext";
import { LoginType } from "@/lib/utils";
import Loader from "@/components/loader";
import { observer } from "mobx-react-lite";
import { useAuth, useUser } from "@clerk/nextjs";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { createUser } from "@/app/api/services/user";
import VideoItem from "@/components/videoItem/page";
import FolderItem from "@/components/folderItem";
import CreateFolder from "@/components/createFolder";

const OrganizationUIComponent: React.FC = observer(async () => {
  const { getToken } = useAuth();
  const { user } = useUser();
  const { OrganizationContentStore, UserStore } = useStore();

  const [page, setPage] = useState(OrganizationContentStore.page);
  const [loading, setLoading] = useState(OrganizationContentStore.loading);
  const [organizationContent, setOrganizationContent] = useState(
    OrganizationContentStore.organizationContent,
  );
  const [totalPages, setTotalPages] = useState(
    OrganizationContentStore.totalPages,
  );
  const [lastSelectedVideoIndex, setLastSelectedVideoIndex] = useState(null);
  const [hasMore, setHasMore] = useState(OrganizationContentStore.hasMore);
  const [sortOrder, setSortOrder] = useState(
    OrganizationContentStore.sortOrder,
  );
  const [totalContentLength, setTotalContentLength] = useState<number | string>(
    OrganizationContentStore.totalContentLength,
  );
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const observerRef = useRef<IntersectionObserver | null>(null);
  // Infinite scroll observer
  const lastAssetElementRef = useCallback(
    (node: HTMLDivElement) => {
      if (loading || !hasMore) return;
      if (observerRef.current) observerRef.current.disconnect();
      observerRef.current = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          const newPage = page + 1;
          setPage(newPage);
          OrganizationContentStore.setPage(newPage);
        }
      });
      if (node) observerRef.current.observe(node);
    },
    [loading, hasMore, page, OrganizationContentStore],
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

  const setAccessToken = async () => {
    const template = "ClikJWT";
    const accessToken = await getToken({ template });
    localStorage.setItem("authToken", accessToken!);
  };

  useEffect(() => {
    if (!UserStore.user) {
      UserStore.fetchUser();
    }
  }, [UserStore]);

  useEffect(() => {
    setAccessToken();
    if (UserStore.isFrom === LoginType.signUp) {
      createUser(
        {
          first_name: user?.firstName,
          last_name: user?.lastName,
          email: user?.emailAddresses[0].emailAddress,
          phone_number: user?.phoneNumbers[0].phoneNumber,
          external_id: user?.id,
        },
        (res: any) => {
          console.log(res, "res");
          UserStore.setIsFrom(LoginType.default);
        },
        (err: any) => {
          console.log(err, "err");
          UserStore.setIsFrom(LoginType.default);
        },
      );
    }
  }, []);

  useEffect(() => {
    if (page === 1) {
      handleFetchContent(page);
    }
  }, [page, UserStore.user?.user_organizations]);

  useEffect(() => {
    if (page > 1 && page <= totalPages) {
      handleFetchContent(page);
    }
  }, [page, totalPages, UserStore.user?.user_organizations]);

  const handleFetchContent = async (pageNumber: number) => {
    setLoading(true);
    await getAllOrganizationContent(
      UserStore.user?.user_organizations[0].organization_id,
      pageNumber,
      10,
      "new",
      (response) => {
        const { results, pagination } = response;
        setTotalContentLength(pagination?.totalHits);
        setOrganizationContent((prevContent) => [...results]);
        setTotalPages(pagination.totalPages);
        setHasMore(pageNumber < pagination.totalPages);
        OrganizationContentStore.appendOrganizationContent(results);
        OrganizationContentStore.setTotalPages(pagination.totalPages);
        OrganizationContentStore.setTotalContentLength(pagination.totalHits);
        OrganizationContentStore.setHasMore(pageNumber < pagination.totalPages);
        OrganizationContentStore.setLoading(false);
        setLoading(false);
      },
      () => {
        console.error("Failed to fetch content:");
      },
    );
  };

  useEffect(() => {
    const fetchAlbumsData = async () => {
      if (!albumsFolderStore.selectedAlbumId) {
        await albumsFolderStore.fetchAlbums(
          UserStore.user?.user_organizations[0].organization_id,
        );
      } else {
        await albumsFolderStore.fetchAlbumsbyId(
          albumsFolderStore.selectedAlbumId,
        );
      }
    };

    fetchAlbumsData().catch((err) =>
      console.error("Error fetching albums:", err),
    );
  }, [albumsFolderStore.selectedAlbumId, UserStore.user]);

  useEffect(() => {
    setLoading(OrganizationContentStore.loading);
    setOrganizationContent(OrganizationContentStore.organizationContent);
    setTotalPages(OrganizationContentStore.totalPages);
    setTotalContentLength(OrganizationContentStore.totalContentLength);
    setSortOrder(OrganizationContentStore.sortOrder);
    setHasMore(OrganizationContentStore.hasMore);
  }, [OrganizationContentStore]);

  const handleSelectItem = (id, index, event) => {
    if (event.shiftKey && lastSelectedVideoIndex !== null) {
      const start = Math.min(lastSelectedVideoIndex, index);
      const end = Math.max(lastSelectedVideoIndex, index);
      const rangeIds = organizationContent.slice(start, end + 1).map((item) => item.file_id);
      console.log("first",rangeIds,lastSelectedVideoIndex,"last");
      setSelectedIds((prevSelectedIds) => {
        return [...new Set([...prevSelectedIds, ...rangeIds])];
      });
    } else if (event.ctrlKey || event.metaKey) {
      setSelectedIds((prevSelectedIds) =>
        prevSelectedIds.includes(id)
          ? prevSelectedIds.filter((selectedId) => selectedId !== id) 
          : [...prevSelectedIds, id] 
      );
      setLastSelectedVideoIndex(index); 
    }
  };

  return (
    <div className="container mx-auto bg-black">
      <div className="flex justify-between items-center mb-9">
        <h1 className="text-white lg:text-2xl text-2xl font-medium flex gap-4 items-center">
          My Content{" "}
          <div className="text-base text-[#868686]">
            {totalContentLength} total items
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
          <Button
            asChild
            className="border text-white rounded-md px-[16px] !py-[12px]"
            size="lg"
          >
            <Link href="">
              <Icon icon="icon-park-outline:upload-two" className="text-lg" />
              Upload Content
            </Link>
          </Button>
        </div>
      </div>

      {/* Folder list */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-9">
        {albumsFolderStore.loading ? (
          <div className="flex justify-center items-center col-span-full">
            <div className="loader">
              <Loader />
            </div>
          </div>
        ) : albumsFolderStore.selectedAlbumId ? (
          albumsFolderStore?.albumsbyID?.map((item) =>
            item.other_albums.map((folder) => (
              <FolderItem key={folder.id} folder={folder} />
            )),
          )
        ) : (
          albumsFolderStore.albums &&
          albumsFolderStore.albums.length > 0 &&
          albumsFolderStore.albums.map((folder) => (
            <FolderItem
              key={folder.id}
              folder={folder}
              handleDeleteFolder={handleDeleteFolder}
            />
          ))
        )}
        <CreateFolder isNew={true} isBgColor={true} isRename={false} />
      </div>

      {/* Content grid */}
      {!loading && organizationContent.length === 0 ? (
        <div className="text-center text-white text-lg">No data found.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {organizationContent.map((asset, index) => (
            <VideoItem
              key={asset.file_id}
              asset={asset}
              selectedIds={selectedIds}
              // assets={organizationContent}
              // selectedIndex={lastSelectedVideoIndex}
              // setSelectedIndex={setLastSelectedVideoIndex}
              index={index}
              handleClick={(event : ReactEventHandler)=>handleSelectItem(asset.file_id,index,event)}
              ref={
                index === organizationContent.length - 1
                  ? lastAssetElementRef
                  : null
              }
            />
          ))}
        </div>
      )}
      {loading && <Loader />}
    </div>
  );
});

export default OrganizationUIComponent;
