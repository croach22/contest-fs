"use client";
import React, { useState } from "react";
import { Icon } from "@iconify/react";
import Link from "next/link";
import myImage from "../../assets/images/dummy-image.png";
import Image from "next/image";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import SearchResults from "@/components/searchResults/page";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const OrganizationUIComponent = () => {
  const staticFolders = [
    { id: 1, name: "Folder 1" },
    { id: 2, name: "Folder 2" },
    { id: 3, name: "Folder 3" },
  ];

  const staticOrganizationContent = [
    {
      file_id: 1,
      filename: "Video 1",
      created_time: "2023-10-12",
      variants: {
        p480: {
          thumbnail_url: "https://via.placeholder.com/150",
          duration_in_ms: 60000,
        },
        full: { video_url: "https://via.placeholder.com/150" },
      },
    },
    {
      file_id: 2,
      filename: "Video 2",
      created_time: "2023-10-13",
      variants: {
        p480: {
          thumbnail_url: "https://via.placeholder.com/150",
          duration_in_ms: 120000,
        },
        full: { video_url: "https://via.placeholder.com/150" },
      },
    },
  ];

  const [loading, setLoading] = useState(false);
  const [organizationContent, setOrganizationContent] = useState(
    staticOrganizationContent,
  );

  const VideoItem = React.forwardRef(({ asset, index }, ref) => {
    return (
      <div className={`relative cursor-pointer`}>
        <div className="relative max-w-[208px] max-h-[150px] h-[150px] w-full rounded-md">
          <Image
            src={myImage}
            alt={asset.filename}
            className="w-full h-full object-cover rounded-md"
          />
          <div className="absolute bottom-[1.6px] right-2 bg-opacity-50 text-white text-sm">
            10:12
          </div>
        </div>
        <div className="absolute right-[0px] top-[10px]">
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Icon
                icon="ph:dots-three-vertical"
                className="flex-shrink-0 cursor-pointer text-white text-xl"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="text-white bg-black">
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
          <p className="text-white truncate max-w-[70%]">{asset.filename}</p>
          <p className="text-gray-400 text-sm whitespace-nowrap">
            {asset?.created_time}
          </p>
        </div>
      </div>
    );
  });

  const FolderItem = ({ folder }) => {
    return (
      <div
        className={`flex items-center justify-between max-w-[238px] max-h-[52px] w-full border border-white rounded-md py-4 pl-4 pr-2 text-base`}
      >
        <div className="flex gap-2 items-center cursor-pointer">
          <Icon icon="mdi-light:folder" className="h-5 w-5 text-white" />
          <div className="!truncate min-w-0 text-white">{folder.name}</div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger>
            <Icon
              icon="ph:dots-three-vertical"
              className="flex-shrink-0 cursor-pointer text-white text-xl"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent className="text-white bg-black">
            <DropdownMenuItem asChild>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="ghost">Rename Folder</Button>
                </DialogTrigger>
                <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
                  <DialogHeader>
                    <DialogTitle className="text-center text-xl font-semibold mb-4">
                      RENAME FOLDER
                    </DialogTitle>
                  </DialogHeader>
                  <div className="mb-6">
                    <input
                      type="text"
                      placeholder="Enter folder name"
                      defaultValue="Weekly Podcast"
                      className="w-full bg-gray-800 text-white placeholder-gray-400 p-2 rounded focus:outline-none focus:ring-2 focus:ring-gray-700"
                    />
                  </div>
                  <Button className="w-full bg-gray-700 hover:bg-gray-600 text-white rounded-md py-2">
                    Save
                  </Button>
                </DialogContent>
              </Dialog>
            </DropdownMenuItem>
            <DropdownMenuItem>Delete Folder</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  };

  if (true) {
    return <SearchResults />;
  }

  return (
    <div className="container mx-auto bg-black">
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-white lg:text-2xl text-xl font-medium flex gap-2 items-center">
          My Content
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
              <DropdownMenuRadioGroup
              // value={contentType}
              // onValueChange={setContentType}
              >
                <DropdownMenuRadioItem value="all">
                  All Content
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="photos">
                  Photos
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="videos">
                  Videos
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuSeparator className="text-white" />
              <DropdownMenuLabel>Sort By</DropdownMenuLabel>
              <DropdownMenuSeparator className="text-white" />
              <DropdownMenuRadioGroup
              // value={sortOrder}
              // onValueChange={setSortOrder}
              >
                <DropdownMenuRadioItem value="newest">
                  Newest to Oldest
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="oldest">
                  Oldest to Newest
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* <DropdownFilter
            title={ */}

          {/* }
            options={filterOptions}
          /> */}
          {/* <select
            className="appearance-none p-2 bg-black text-white border border-gray-600 rounded-md pr-8 customselect"
            // onChange={handleSortOrderChange}
            // value={
            //   sortOrder === "new" ? "Newest to Oldest" : "Oldest to Newest"
            // }
          >
            <option>Newest to Oldest</option>
            <option>Oldest to Newest</option>
          </select> */}
          <Button
            asChild
            className="border text-white rounded-full px-[24px] !py-[10px]"
            size="lg"
          >
            <Link href="">
              {" "}
              <Icon icon="icon-park-outline:upload-two" className="text-lg" />
              Upload Content
            </Link>
          </Button>
        </div>
      </div>

      {/* Folder list */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
        {staticFolders.map((folder) => (
          <FolderItem key={folder.id} folder={folder} />
        ))}
        <button className="flex items-center gap-2 max-w-[238px] max-h-[52px] w-full bg-[#4B4B4B] rounded-md py-4 pl-4 pr-2 text-base text-white">
          <Icon
            icon="fluent:folder-add-28-regular"
            className="h-5 w-5 text-white"
          />{" "}
          Create New Folder
        </button>
      </div>

      {/* Content grid */}
      {!loading && organizationContent.length === 0 ? (
        <div className="text-center text-white text-lg">No data found.</div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {organizationContent.map((asset, index) => (
            <VideoItem key={asset.file_id} asset={asset} index={index} />
          ))}
        </div>
      )}
    </div>
  );
};

export default OrganizationUIComponent;
