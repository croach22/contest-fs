"use client";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Icon } from "@iconify/react/dist/iconify.js";
import Image from "next/image";
import React, { useState } from "react";
import { ChevronDownIcon } from "@radix-ui/react-icons";
import { observer } from "mobx-react-lite";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import DummyImage from "../../../app/assets/images/images-dummy.jpg";
import DummyImage2 from "../../../app/assets/images/images-dummy-2.jpg";
import { useRouter } from "next/navigation";

const SearchResults = observer(() => {
  const [state, setState] = useState({ sortOrder: "newest" });
  const router = useRouter();

  const handleSortChange = (sortOrder: string) => {
    setState((prevState) => ({ ...prevState, sortOrder }));
  };

  const handleVideoNavigation = () => {
    router.push("/dashboard/visualVideoDetails");
  };

  const items = [
    {
      id: 1,
      image: DummyImage,
      title: "Finance12345.mov",
      date: "01/02/24",
      size: "5.0gb",
      clips: 12,
    },
    {
      id: 2,
      image: DummyImage2,
      title: "Finance12345.mov",
      date: "01/02/24",
      size: "5.0gb",
      clips: 12,
    },
    {
      id: 3,
      image: DummyImage,
      title: "Finance56789.mov",
      date: "02/03/24",
      size: "4.0gb",
      clips: 10,
    },
    {
      id: 4,
      image: DummyImage2,
      title: "Finance89012.mov",
      date: "03/04/24",
      size: "6.0gb",
      clips: 14,
    },
  ];

  return (
    <div className="container mx-auto bg-black">
      <div className="flex justify-between items-center mb-9">
        <h1 className="text-white lg:text-2xl text-2xl font-medium flex gap-4 items-center">
          {items.length} results found
        </h1>
        <Tabs
          defaultValue="Clips"
          className="text-white bg-[#393939] rounded-full"
        >
          <TabsList>
            <TabsTrigger value="Clips">Clips</TabsTrigger>
            <TabsTrigger value="Videos">Videos</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative flex max-w-[204px] items-center gap-5 !border-[#727272] border-[1px] rounded-md">
          <DropdownMenu>
            <DropdownMenuTrigger className="text-white text-sm flex gap-[70px] items-center px-3 py-1 !border-[#727272] rounded-md justify-between outline-none">
              Sort By <ChevronDownIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-black text-white" align="center">
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                className="font-extrabold pl-4"
                onClick={() => handleSortChange("mostrelavant")}
              >
                Most Relevant
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                onClick={() => handleSortChange("newest")}
                className="pl-4"
                // checked={state.sortOrder === "newest"}
              >
                Newest to Oldest
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                className="pl-4"
                onClick={() => handleSortChange("oldest")}
                // checked={state.sortOrder === "oldest"}
              >
                Oldest to Newest
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="max-w-[275px] w-full rounded-t-md cursor-pointer"
            onClick={handleVideoNavigation}
          >
            <div className="relative">
              <div className="top-2 absolute right-1">
                <Icon
                  icon="entypo:dots-three-vertical"
                  className="flex-shrink-0 cursor-pointer text-white text-xl font-extrabold"
                />
              </div>
              <Image
                src={item.image}
                alt={item.title}
                className="w-full h-full object-cover rounded-md"
                width={100}
                height={100}
              />
              <div className="flex justify-between absolute bottom-2 w-full px-2">
                <div className="bg-opacity-50 text-white text-sm">
                  {item.clips} clips spotted
                </div>
                <div className="bg-opacity-50 text-white text-sm">
                  {item.clips}
                </div>
              </div>
            </div>
            <div className="p-3 bg-[#363636] rounded-b-md text-white">
              <h2 className="text-lg font-semibold">{item.title}</h2>
              <div className="flex items-center text-[12px] mt-1 text-[#9B9B9B]">
                <span>{item.date}</span>
                <span className="mx-2">•</span>
                <span>{item.size}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

export default SearchResults;
