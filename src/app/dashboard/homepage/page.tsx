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
import { formatDate, formatTime } from "@/lib/utils";
import Loader from "@/components/loader/page";
import { observer } from "mobx-react-lite";
import { useUser } from "@clerk/nextjs";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { createUser } from "@/app/api/services/user";
const staticFolders = [
  { id: 1, name: "click-gallery-1" },
  { id: 2, name: "click-gallery-3" },
  { id: 3, name: "click-jalpesh" },
];

const OrganizationUIComponent: React.FC = observer(async () => {
  const { OrganizationContentStore, AlbumsFolderStore, AuthCheckStore } =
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

  const userData = {
    first_name: user?.firstName,
    last_name: user?.lastName,
    email: user?.emailAddresses[0].emailAddress,
    phone_number: user?.phoneNumbers[0].phoneNumber,
    external_id: user?.id,
  };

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

  useEffect(() => {
    if (AuthCheckStore.isFromSignUp) {
      createUser(
        userData,
        (res) => {
          console.log(res, "res");
          AuthCheckStore.setIsFromSignUp(false);
        },
        (err) => {
          console.log(err, "err");
          AuthCheckStore.setIsFromSignUp(false);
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

  const VideoItem = React.forwardRef(({ asset, index }, ref) => {
    return (
      <div className={`relative cursor-pointer`}>
        <div className="relative max-w-[208px] max-h-[150px] h-[150px] w-full rounded-md">
          <Image
            src={asset?.variants?.full?.url}
            alt={asset.filename}
            className="w-full h-full object-cover rounded-md"
            width={100}
            height={100}
          />
          <div className="absolute bottom-[1.6px] right-2 bg-opacity-50 text-white text-sm">
            {formatTime(asset?.variants?.full?.width)}
          </div>
        </div>
        <div className="absolute right-[0px] top-[10px]">
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Icon
                icon="entypo:dots-three-vertical"
                className="flex-shrink-0 cursor-pointer text-white text-xl font-extrabold"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="text-white bg-black text-sm">
              <DropdownMenuItem>
                <Icon icon="ic:baseline-open-in-full" className="text-white" />
                Open
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon icon="bytesize:download" className="text-white" />{" "}
                Download
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon icon="cil:pencil" /> Rename
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon icon="fluent:delete-20-regular" /> Delete Folder
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="mt-2 flex justify-between items-center">
          <p className="text-white truncate max-w-[70%] text-base">
            {asset.filename}
          </p>
          <p className="text-gray-400 text-xs whitespace-nowrap">
            {formatDate(asset?.created_time)}
          </p>
        </div>
      </div>
    );
  });

  const FolderItem = ({ folder }) => {
    return (
      <div
        className={`flex items-center justify-between max-w-[238px] max-h-[52px] w-full border border-[#F9F7F1] rounded-md px-4 py-2 text-base`}
      >
        <div className="flex gap-2 items-center cursor-pointer w-full">
          <Icon
            icon="material-symbols:folder-outline"
            className="h-5 w-5 text-white"
          />
          <div className="text-white text-sm truncate max-w-[3rem] sm:max-w-[6rem] md:max-w-[8rem] lg:max-w-[12rem] font-medium">
            {folder?.name}
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Icon
              icon="entypo:dots-three-vertical"
              className="flex-shrink-0 cursor-pointer text-white text-base"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="text-white bg-black flex flex-col text-sm">
            <DropdownMenuItem className="flex items-center gap-2 px-3 py-2 rounded-md">
              <Icon
                icon="ic:baseline-open-in-full"
                className="text-white text-base"
              />
              Open
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Dialog>
                <DialogTrigger className="flex items-center gap-2 px-3 py-2 rounded-md">
                  <Icon
                    icon="fluent:edit-12-regular"
                    className="text-white text-base"
                  />{" "}
                  Rename Folder
                </DialogTrigger>
                <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-semibold mb-2">
                      Rename Folder
                    </DialogTitle>
                  </DialogHeader>
                  <div className="mb-4">
                    <input
                      type="text"
                      placeholder="New Folder"
                      className="w-full bg-black text-white p-2 rounded border-[#9B9B9B] border focus:outline-none"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <DialogClose asChild>
                      <Button
                        variant="ghost"
                        className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
                      >
                        Cancel
                      </Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button className="bg-white text-black rounded-md py-2">
                        Continue
                      </Button>
                    </DialogClose>
                  </div>
                </DialogContent>
              </Dialog>
            </DropdownMenuItem>

            <DropdownMenuItem asChild>
              <Dialog>
                <DialogTrigger className="flex items-center gap-2 px-3 py-2 rounded-md">
                  <Icon icon="uiw:delete" className="text-white text-base" />{" "}
                  Delete Folder
                </DialogTrigger>
                <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
                  <DialogHeader>
                    <DialogTitle className="text-lg font-semibold mb-2">
                      Delete Folder
                    </DialogTitle>
                  </DialogHeader>
                  <p className="mb-2 text-white">
                    Are you sure you want to delete this folder? This action
                    cannot be undone.
                  </p>
                  <div className="flex justify-end gap-2">
                    <DialogClose asChild>
                      <Button
                        variant="ghost"
                        className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
                      >
                        Cancel
                      </Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button
                        className="bg-gray-100 text-black rounded-md py-2"
                        onClick={handleDeleteFolder}
                      >
                        Folder Content
                      </Button>
                    </DialogClose>
                  </div>
                </DialogContent>
              </Dialog>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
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
        {staticFolders.map((folder) => (
          <FolderItem key={folder.id} folder={folder} />
        ))}
        <Dialog>
          <DialogTrigger asChild>
            <button className="flex items-center gap-2 max-w-[208px] max-h-[40px] w-full bg-[#4B4B4B] font-medium rounded-md py-4 pl-4 pr-2 text-sm text-white">
              <Icon
                icon="fluent:folder-add-28-regular"
                className="h-5 w-5 text-white"
              />
              Create New Folder
            </button>
          </DialogTrigger>
          <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
            <DialogHeader>
              <DialogTitle className="text-left text-xl font-semibold mb-4">
                Create a new folder
              </DialogTitle>
            </DialogHeader>
            <div className="mb-6">
              <input
                type="text"
                placeholder="New Folder"
                className="w-full bg-black text-white p-2 rounded border-[#9B9B9B] border focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button
                  variant="ghost"
                  className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
                >
                  Cancel
                </Button>
              </DialogClose>
              <DialogClose asChild>
                <Button className="bg-white text-black rounded-md py-2">
                  Continue
                </Button>
              </DialogClose>
            </div>
          </DialogContent>
        </Dialog>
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
