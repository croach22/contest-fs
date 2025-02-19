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
import { useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";
import Loader from "@/components/loader";
import { Button } from "@/components/ui/button";
import { SortOrder } from "@/enums/sort-order";

const SearchResults = observer(() => {
  const router = useRouter();
  const { session } = useSession();

  const OrganizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships || [],
    session?.lastActiveOrganizationId ?? "",
  );
  const userOrganizationId = OrganizationDetails?.id || "";

  useEffect(() => {
    if (headerDataStore.searchInput.trim() === "") {
      router.push("/dashboard");
    }
  }, [router, headerDataStore.searchInput]);

  const handleSortChange = (sortOrder: SortOrder | undefined) => {
    headerDataStore.setSortOrder(sortOrder);
  };

  const handleToggleChange = (toggleValue: string) => {
    headerDataStore.setClipVideoToggle(toggleValue);
  };

  return (
    <div className="container mx-auto bg-black">
      <div className="flex justify-between items-center mb-9">
        <h1 className="text-white md:text-2xl text-lg font-medium flex gap-4 items-center">
          {headerDataStore.clipsFoundText}
        </h1>
        <Tabs
          defaultValue="video"
          className="text-white bg-[#393939] rounded-full"
          onValueChange={(value) => handleToggleChange(value)}
        >
          <TabsList>
            <TabsTrigger value="video">Videos</TabsTrigger>
            <TabsTrigger value="clip">Clips</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative flex max-w-[150px] md:max-w-[204px] items-center gap-5 !border-[#727272] border-[1px] rounded-md">
          <DropdownMenu>
            <DropdownMenuTrigger className="text-white text-sm flex gap-[35px] md:gap-[70px]  items-center px-3 py-1 !border-[#727272] rounded-md justify-between outline-none">
              Sort By <ChevronDownIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-black text-white" align="center">
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                className={`pl-4 ${
                  headerDataStore.sortOrder === undefined
                    ? "font-extrabold"
                    : ""
                }`}
                onClick={() => handleSortChange(undefined)}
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
              <DropdownMenuCheckboxItem
                className={`pl-4 ${
                  headerDataStore.sortOrder === "a-z" ? "font-extrabold" : ""
                }`}
                onClick={() => handleSortChange("a-z")}
              >
                A-Z
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                className={`pl-4 ${
                  headerDataStore.sortOrder === "z-a" ? "font-extrabold" : ""
                }`}
                onClick={() => handleSortChange("z-a")}
              >
                Z-A
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {headerDataStore.loading && !headerDataStore.nextPageToken ? (
        <div className="flex justify-center h-screen mt-6">
          <Loader />
        </div>
      ) : headerDataStore.audioVisualToggle === "Audio" &&
        headerDataStore.clipVideoToggle === "clip" ? (
        <AudioClipSearchResults />
      ) : (
        <CommonSearchResults />
      )}

      {headerDataStore.searchResults && headerDataStore.nextPageToken && (
        <div className="flex justify-center mt-6">
          <Button
            className="text-white bg-[#393939] rounded-md px-4 py-2"
            onClick={() =>
              headerDataStore.loadMore({ organizationId: userOrganizationId })
            }
            disabled={headerDataStore.loading}
          >
            {headerDataStore.loading ? "Loading..." : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
});

export default SearchResults;
