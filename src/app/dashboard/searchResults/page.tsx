"use client";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import React, { useEffect } from "react";
import { ChevronDownIcon } from "@radix-ui/react-icons";
import { observer } from "mobx-react-lite";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import AudioClipSearchResults from "@/components/AudioClipSearchResults";
import { headerDataStore } from "@/store/HeaderDataStore";
import CommonSearchResults from "@/components/commonSearchResults";
import { useRouter } from "next/navigation";

const SearchResults = observer(() => {
  const router = useRouter();

  useEffect(() => {
    if (headerDataStore.searchInput.trim() === "") {
      router.push("/dashboard");
    }
  }, [router, headerDataStore.searchInput]);

  const handleSortChange = (sortOrder: string) => {
    headerDataStore.setsortOrder(sortOrder);
  };

  const handleToggleChange = (toggleValue: string) => {
    headerDataStore.setclipVideoToggle(toggleValue);
  };

  return (
    <div className="container mx-auto bg-black">
      <div className="flex justify-between items-center mb-9">
        <h1 className="text-white lg:text-2xl text-2xl font-medium flex gap-4 items-center">
          {headerDataStore?.searchResults?.results?.length
            ? `${headerDataStore?.searchResults?.results?.length} clips Found`
            : "0 clips Found"}
        </h1>
        <Tabs
          defaultValue="clip"
          className="text-white bg-[#393939] rounded-full"
          onValueChange={(value) => handleToggleChange(value)}
        >
          <TabsList>
            <TabsTrigger value="clip">Clips</TabsTrigger>
            <TabsTrigger value="video">Videos</TabsTrigger>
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
                className={`pl-4 ${
                  headerDataStore.sortOrder === "" ? "font-extrabold" : ""
                }`}
                onClick={() => handleSortChange("")}
              >
                Most Relevant
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                className={`pl-4 ${
                  headerDataStore.sortOrder === "new" ? "font-extrabold" : ""
                }`}
                onClick={() => handleSortChange("new")}
              >
                Newest to Oldest
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                className={`pl-4 ${
                  headerDataStore.sortOrder === "old" ? "font-extrabold" : ""
                }`}
                onClick={() => handleSortChange("old")}
              >
                Oldest to Newest
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {headerDataStore.audioVisualToggle === "Audio" &&
      headerDataStore.clipVideoToggle === "clip" ? (
        <AudioClipSearchResults />
      ) : (
        <CommonSearchResults />
      )}
      <div id="scroll-anchor" style={{ height: "1px" }} />
    </div>
  );
});

export default SearchResults;
