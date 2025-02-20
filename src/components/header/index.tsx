"use client";
import Link from "next/link";
import { Input } from "../ui/input";
import { Button } from "@/components/ui/button";
import ClikLogo from "../../app/assets/images/clik-header.png";
import { Icon } from "@iconify/react";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { observer } from "mobx-react-lite";
import { headerDataStore } from "@/store/HeaderDataStore";
import { getSearchResults } from "@/app/api/services/search";
import { useSession } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";
import { videoDetailsHeaderDataStore } from "@/store/VideoDetailsHeaderDataStore";
import { videoDetailsStore } from "@/store/VideoDetailsStore";
import Image from "next/image";
import { HeaderProps } from "@/types/layout";
import { useSidebar } from '../sidebar';

export const Header: React.FC<HeaderProps> = observer(
  ({ isHidden }) => {
    const { videoId } = useParams<{ videoId: string }>();
    const { open, setOpen } = useSidebar();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState("Visual");
    const [error, setError] = useState("");
    const { session } = useSession();

    const handleToggleChange = (toggleValue: string) => {
      setActiveTab(toggleValue);
      headerDataStore.setAudioVisualToggle(toggleValue);
    };

    const OrganizationDetails = getLastActiveOrganizationDetails(
      session?.user.organizationMemberships || [],
      session?.lastActiveOrganizationId || "",
    );
    const useOrganizationId = OrganizationDetails?.id || "";

    const getQueryType = (): string =>
      activeTab === "Audio" ? "conversation" : "visual";

    useEffect(() => {
      if (videoId) videoDetailsStore.fetchVideoDetails(+videoId);
      if (!videoId && !headerDataStore.searchInput) return;
    }, [videoId]);

    const fetchSearchResults = async () => {
      if (
        !headerDataStore.searchInput.trim() &&
        !videoDetailsHeaderDataStore.videoDetailsSearchInputValue.trim()
      )
        return;
      const queryType = getQueryType();
      headerDataStore.setLoading(true);
      try {
        await getSearchResults(
          !videoId
            ? headerDataStore.searchInput
            : videoDetailsHeaderDataStore.videoDetailsSearchInputValue,
          queryType,
          useOrganizationId,
          1,
          25,
          videoId ? "clip" : headerDataStore.clipVideoToggle,
          headerDataStore.sortOrder,
          (res) => {
            headerDataStore.setSearchResults(res);
          },
          () => {},
          videoId && videoDetailsHeaderDataStore.externalId,
        );
      } catch (err) {
        console.error("Error fetching search results:", err);
      } finally {
        headerDataStore.setLoading(false);
      }
    };

    useEffect(() => {
      if (headerDataStore.searchInput.trim()) {
        fetchSearchResults();
      }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
      useOrganizationId,
      headerDataStore.clipVideoToggle,
      headerDataStore.audioVisualToggle,
      headerDataStore.sortOrder,
      videoId,
    ]);

    const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        handleSearch();
      }
    };

    useEffect(() => {
      if (videoId) {
        if (videoDetailsHeaderDataStore.videoDetailsSearchInputValue.trim()) {
          fetchSearchResults();
        }
      } else {
        if (headerDataStore.searchInput.trim()) {
          fetchSearchResults();
        }
      }
      setError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [videoId, headerDataStore.audioVisualToggle]);

    const handleSearch = () => {
      if (videoId) {
        if (!videoDetailsHeaderDataStore.videoDetailsSearchInputValue.trim()) {
          setError("Please enter a search term for Video Details.");
          return;
        }
        setError("");
        fetchSearchResults();
      } else {
        if (!headerDataStore.searchInput.trim()) {
          setError("Please enter a search term for Search Results.");
          return;
        }
        setError("");
        fetchSearchResults();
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
          <Link href="/user-profile">
            <Icon
              icon="pajamas:profile"
              className="text-6xl h-7 w-7 cursor-pointer text-white"
            />
          </Link>
        </div>
        <header
          className={`container flex items-center justify-center mx-auto p-4 gap-3 ${
            isHidden() ? "md:px-[112px] px-8" : ""
          }`}
        >
          {isHidden() ? (
            <Link
              href="/dashboard"
              className="items-center gap-2 mr-auto hidden md:block"
            >
              <div className="w-auto cursor-pointer">
                <Image src={ClikLogo} alt="clik-logo" />
              </div>
            </Link>
          ) : null}
          <Tabs
            defaultValue="Visual"
            className="text-white bg-[#393939] rounded-full hidden md:block"
            onValueChange={(value) => handleToggleChange(value)}
          >
            <TabsList>
              <TabsTrigger value="Visual">Visual</TabsTrigger>
              <TabsTrigger value="Audio">Audio</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative w-full">
            <Input
              value={
                videoId
                  ? videoDetailsHeaderDataStore.videoDetailsSearchInputValue
                  : headerDataStore.searchInput
              }
              onChange={(e) => {
                if (videoId) {
                  videoDetailsHeaderDataStore.setVideoDetailsSearchInputValue(
                    e.target.value,
                  );
                } else {
                  headerDataStore.setSearchInput(e.target.value);
                }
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
          </div>
          <Button
            className="rounded-md bg-white px-[24px] !py-[10px]"
            size="lg"
            onClick={handleSearch}
          >
            Search
          </Button>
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
