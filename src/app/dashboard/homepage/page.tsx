"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import Link from "next/link";
import Image from "next/image";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { getAllOrganizationContent } from "@/app/api/services/search";
import { useStore } from "@/context/StoreContext";
import { formatDate, formatTime, LoginType } from "@/lib/utils";
import Loader from "@/components/loader/page";
import { observer } from "mobx-react-lite";
import { useAuth, useUser } from "@clerk/nextjs";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { createUser } from "@/app/api/services/user";
import VideoItem from "@/components/videoItem/page";
import FolderItem from "@/components/folderItem/page";
import CreateFolder from "@/components/createFolder/page";
const staticFolders = [
  { id: 1, name: "click-gallery-1" },
  { id: 2, name: "click-gallery-3" },
  { id: 3, name: "click-jalpesh" },
];

const OrganizationUIComponent: React.FC = observer(async () => {
  const { getToken } = useAuth();
  const { OrganizationContentStore, AlbumsFolderStore, UserStore } =
    useStore();

  const { user } = useUser();

  const [page, setPage] = useState(OrganizationContentStore.page);
  const [loading, setLoading] = useState(OrganizationContentStore.loading);
  const [organizationContent, setOrganizationContent] = useState(
    OrganizationContentStore.organizationContent,
  );
  const [totalPages, setTotalPages] = useState(
    OrganizationContentStore.totalPages,
  );
  const [hasMore, setHasMore] = useState(OrganizationContentStore.hasMore);
  const [sortOrder, setSortOrder] = useState(
    OrganizationContentStore.sortOrder,
  );
  const [totalContentLength, setTotalContentLength] = useState<number | string>(
    OrganizationContentStore.totalContentLength,
  );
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

  

  const handleDeleteFolder = async () => {
    if (selectedFolderId) {
      albumsFolderStore.deleteAlbum(
        selectedFolderId,
        "org-Id",
        () => {
          albumsFolderStore.fetchAlbums("org- ID");
          albumsFolderStore.fetchAlbumsbyId(albumsFolderStore.selectedAlbumId); // || folder list ID
        },
        (err) => {
          console.log("err", err);
        },
      );
    }
  };

  const setAccessToken = async () => {
    const template = 'ClikJWT'
    const accessToken = await getToken({ template })
    localStorage.setItem("authToken", accessToken!)
  }

  useEffect(() => {
      setAccessToken()
    
    if (UserStore.isFrom === LoginType.signUp) {
      createUser(
        {
          first_name: user?.firstName,
          last_name: user?.lastName,
          email: user?.emailAddresses[0].emailAddress,
          phone_number: user?.phoneNumbers[0].phoneNumber,
          external_id: user?.id,
        },
        (res) => {
          console.log(res, "res");
          UserStore.setIsFrom(LoginType.default);
        },
        (err) => {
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
  }, [page]);

  useEffect(() => {
    if (page > 1 && page <= totalPages) {
      handleFetchContent(page);
    }
  }, [page, totalPages]);

  const handleFetchContent = async (pageNumber: number) => {
    setLoading(true);
    await getAllOrganizationContent(
      "25cc35e2-eb1c-4ac8-906b-3a70462c3866",
      pageNumber,
      10,
      "new",
      (response) => {
        const { results, pagination } = response;
        setTotalContentLength(pagination?.totalHits);
        setOrganizationContent((prevContent) => [...prevContent, ...results]);
        setTotalPages(pagination.totalPages);
        setHasMore(pageNumber < pagination.totalPages);

        // Sync MobX store with local state
        OrganizationContentStore.appendOrganizationContent(results);
        OrganizationContentStore.setTotalPages(pagination.totalPages);
        OrganizationContentStore.setTotalContentLength(pagination.totalHits);
        OrganizationContentStore.setHasMore(pageNumber < pagination.totalPages);
        OrganizationContentStore.setLoading(false);
        setLoading(false);
      },
      (error) => {
        console.error("Failed to fetch content:", error);
      },
    );
  };
  useEffect(() => {
    albumsFolderStore.fetchAlbums("25cc35e2-eb1c-4ac8-906b-3a70462c3866");
  }, [albumsFolderStore]);

  useEffect(() => {
    setLoading(OrganizationContentStore.loading);
    setOrganizationContent(OrganizationContentStore.organizationContent);
    setTotalPages(OrganizationContentStore.totalPages);
    setTotalContentLength(OrganizationContentStore.totalContentLength);
    setSortOrder(OrganizationContentStore.sortOrder);
    setHasMore(OrganizationContentStore.hasMore);
  }, [OrganizationContentStore]);
  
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
        {staticFolders.map((folder) => (
          <FolderItem key={folder.id} folder={folder} handleDeleteFolder={handleDeleteFolder}/>
        ))}
       <CreateFolder isNew={true}/>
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
              index={index}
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
