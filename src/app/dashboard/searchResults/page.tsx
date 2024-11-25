"use client";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { Icon } from "@iconify/react/dist/iconify.js";
import Image from "next/image";
import React, { useState } from "react";
import DummyImage from "../../../app/assets/images/images-dummy.jpg";
import DummyImage2 from "../../../app/assets/images/images-dummy-2.jpg";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

const SearchResults = () => {
  const [state, setState] = useState({ sortOrder: "newest" });

  const handleSortChange = (sortOrder:string) => {
    setState((prevState) => ({ ...prevState, sortOrder }));
  };

  return (
    <div className="container mx-auto bg-black">
      <div className="flex justify-between items-center mb-9">
        <h1 className="text-white lg:text-2xl text-2xl font-medium flex gap-4 items-center">
          12 total items
        </h1>
        <Tabs
          defaultValue="Clip"
          className="text-white bg-[#393939] rounded-full"
        >
          <TabsList>
            <TabsTrigger value="Clip">Clips</TabsTrigger>
            <TabsTrigger value="Video">Videos</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative flex w-max items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Icon
                icon="flowbite:bars-from-left-outline"
                className="text-3xl cursor-pointer text-white"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56 bg-black text-white">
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
        </div>
      </div>
      <div className="flex flex-col gap-9">
        <div className="flex items-center gap-4">
          <span className="text-lg font-normal text-white">Videos</span>{" "}
          <span className="text-sm text-[#F9F7F199]">4 Items found</span>
          <Separator className="bg-[#F9F7F1] w-[80%]" />
        </div>
        <div className="max-w-[275px] w-full rounded-t-md">
          <div className="relative">
            <div className="top-2 absolute right-0">
              <Icon
                icon="entypo:dots-three-vertical"
                className="flex-shrink-0 cursor-pointer text-white text-xl font-extrabold"
              />
            </div>
            <Image
              src={DummyImage}
              alt={""}
              className="w-full h-full object-cover rounded-md"
              width={100}
              height={100}
            />
            <div className="flex justify-between absolute bottom-2 w-full px-2">
              <div className="bg-opacity-50 text-white text-sm">
                12 clips spotted
              </div>
              <div className="bg-opacity-50 text-white text-sm">12</div>
            </div>
          </div>
          <div className="p-3 bg-[#363636] rounded-b-md text-white ">
            <h2 className="text-lg font-semibold">Finance12345.mov</h2>
            <div className="flex items-center text-[12px] mt-1 text-[#9B9B9B]">
              <span>01/02/24</span>
              <span className="mx-2">•</span>
              <span>5.0gb</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-lg font-normal text-white">Clips</span>{" "}
          <span className="text-sm text-[#F9F7F199]">4 Items found</span>
          <Separator className="bg-[#F9F7F1] w-[80%]" />
        </div>
        <div className="max-w-[275px] w-full rounded-t-md">
          <div className="relative">
            <div className="top-2 absolute right-0">
              <Icon
                icon="entypo:dots-three-vertical"
                className="flex-shrink-0 cursor-pointer text-white text-xl font-extrabold"
              />
            </div>
            <Image
              src={DummyImage2}
              alt={""}
              className="w-full h-full object-cover rounded-md"
              width={100}
              height={100}
            />
            <div className="flex justify-between absolute bottom-2 w-full px-2">
              <div className="bg-opacity-50 text-white text-sm">
                12 clips spotted
              </div>
              <div className="bg-opacity-50 text-white text-sm">12</div>
            </div>
          </div>
          <div className="p-3 bg-[#363636] rounded-b-md text-white ">
            <h2 className="text-lg font-semibold">Finance12345.mov</h2>
            <div className="flex items-center text-[12px] mt-1 text-[#9B9B9B]">
              <span>01/02/24</span>
              <span className="mx-2">•</span>
              <span>5.0gb</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchResults;
