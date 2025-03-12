"use client";
import Link from "next/link";
import { Input } from "../ui/input";
import { Button } from "@/components/ui/button";
import ClikLogo from "../../app/assets/images/clik-header.png";
import { Icon } from "@iconify/react";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { observer } from "mobx-react-lite";
import { headerDataStore } from "@/store/HeaderDataStore";
import { useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";
import { videoDetailsStore } from "@/store/VideoDetailsStore";
import Image from "next/image";
import { HeaderProps } from "@/types/layout";
import { useSidebar } from '../sidebar';

export const Header: React.FC<HeaderProps> = observer(
  ({ isHidden }) => {
    const { videoId } = useParams<{ videoId: string }>();
    const { open, setOpen } = useSidebar();
    const router = useRouter();
    const pathname = usePathname();
    const [error, setError] = useState("");
    const { session } = useSession();

    const handleToggleChange = (toggleValue: string) => {
      headerDataStore.setAudioVisualToggle(toggleValue);
    };

    const handleModelProviderChange = (provider: "twelve_labs" | "mixpeek") => {
      headerDataStore.setModelProvider(provider);
    };

    const OrganizationDetails = getLastActiveOrganizationDetails(
      session?.user.organizationMemberships || [],
      session?.lastActiveOrganizationId || "",
    );
    const useOrganizationId = OrganizationDetails?.id || "";

    useEffect(() => {
      if (videoId) videoDetailsStore.fetchVideoDetails(+videoId);
    }, [videoId]);

    // reset search results when pathname changes
    useEffect(() => {
      headerDataStore.setSearchResults([]);
      headerDataStore.setCurrentPage(1);
    }, [pathname]);

    useEffect(() => {
      if (headerDataStore.searchInput.trim()) {
        headerDataStore.fetchSearchResults({
          organizationId: useOrganizationId,
          asset: videoId ? videoDetailsStore.videoDetails : undefined,
        });
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
      useOrganizationId,
      headerDataStore.clipVideoToggle,
      headerDataStore.audioVisualToggle,
      headerDataStore.sortOrder,
      videoId,
      videoDetailsStore.videoDetails,
      headerDataStore.modelProvider,
    ]);

    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        handleSearch();
      }
    };

    const handleSearch = () => {
      if (videoId) {
        if (!headerDataStore.searchInput.trim()) {
          setError("Please enter a search term for Video Details.");
          return;
        }
        setError("");
        headerDataStore.fetchSearchResults({
          organizationId: useOrganizationId,
          asset: videoDetailsStore.videoDetails,
        });
      } else {
        if (!headerDataStore.searchInput.trim()) {
          setError("Please enter a search term for Search Results.");
          return;
        }
        setError("");
        headerDataStore.fetchSearchResults({
          organizationId: useOrganizationId,
        });
        router.push(`/dashboard/searchResults`);
      }
    };

    return (
      <div className="border-b border-opacity-30 border-[#F9F7F1] sticky top-0 z-10 bg-black">
        <div
          className={`container flex items-center justify-between mx-auto lg:p-0 p-4 gap-3 md:hidden ${
            isHidden() ? "md:px-[112px] px-8" : ""
          }`}
        >
          {isHidden() && (
            <Link
              href="/dashboard"
              className="flex items-center gap-2 mr-auto md:hidden"
            >
              <div className="w-auto cursor-pointer">
                <Image src={ClikLogo} alt="clik-logo" />
              </div>
            </Link>
          )}
          <div className="flex justify-between items-center">
            <button
              className={`p-2 text-white ${isHidden() ? "hidden" : ""}`}
              onClick={() => setOpen(!open)}
            >
              <Icon icon="mynaui:sidebar" className="h-6 w-6" />
            </button>
          </div>
          <div className="flex gap-2">
            <Tabs
              defaultValue="Visual"
              className="text-white bg-[#393939] rounded-full"
              onValueChange={(value) => handleToggleChange(value)}
            >
              <TabsList>
                <TabsTrigger value="Visual">Visual</TabsTrigger>
                <TabsTrigger value="Audio">Audio</TabsTrigger>
              </TabsList>
            </Tabs>
            <Tabs
              defaultValue="twelve_labs"
              className="text-white bg-[#393939] rounded-full"
              onValueChange={(value) => handleModelProviderChange(value as "twelve_labs" | "mixpeek")}
            >
              <TabsList>
                <TabsTrigger value="twelve_labs">TwelveLabs</TabsTrigger>
                <TabsTrigger value="mixpeek">Mixpeek</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <Link href="/user-profile">
            <Icon
              icon="pajamas:profile"
              className="text-6xl h-7 w-7 cursor-pointer text-white"
            />
          </Link>
        </div>
        <header
          className={`container flex items-center mx-auto p-4 gap-3 ${
            isHidden() ? "md:px-[112px] px-8" : ""
          }`}
        >
          {isHidden() ? (
            <Link
              href="/dashboard"
              className="items-center gap-2 hidden md:block"
            >
              <div className="w-auto cursor-pointer">
                <Image src={ClikLogo} alt="clik-logo" />
              </div>
            </Link>
          ) : null}
          <div className="hidden md:flex items-center gap-4 flex-1 justify-center max-w-[500px]">
            <Tabs
              defaultValue="Visual"
              className="text-white bg-[#393939] rounded-full"
              onValueChange={(value) => handleToggleChange(value)}
            >
              <TabsList>
                <TabsTrigger value="Visual">Visual</TabsTrigger>
                <TabsTrigger value="Audio">Audio</TabsTrigger>
              </TabsList>
            </Tabs>
            <Tabs
              defaultValue="twelve_labs"
              className="text-white bg-[#393939] rounded-full"
              onValueChange={(value) => handleModelProviderChange(value as "twelve_labs" | "mixpeek")}
            >
              <TabsList>
                <TabsTrigger value="twelve_labs">TwelveLabs</TabsTrigger>
                <TabsTrigger value="mixpeek">Mixpeek</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="relative flex-1 md:flex gap-4">
            <Input
              value={headerDataStore.searchInput}
              onChange={(e) => {
                headerDataStore.setSearchInput(e.target.value);
              }}
              className={`pr-10 border ${
                error ? "border-red-500" : "border-[#9B9B9B]"
              } !placeholder-[#94A3B8] text-[white]`}
              placeholder="What are you looking for?"
              onKeyDown={handleKeyPress}
            />
            {error && (
              <p className="text-red-500 text-xs absolute -bottom-4">{error}</p>
            )}
            <Button
              className="rounded-md bg-white px-[24px] !py-[10px]"
              size="lg"
              onClick={handleSearch}
            >
              Search
            </Button>
          </div>
          <Link href="/user-profile">
            <Icon
              icon="pajamas:profile"
              className="text-6xl h-7 w-7 cursor-pointer text-white hidden md:block"
            />
          </Link>
        </header>
      </div>
    );
  },
);
