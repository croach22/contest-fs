"use client";
import Link from "next/link";
import { Input } from "../ui/input";
import { Button } from "@/components/ui/button";
import ClikLogo from "../clicklogo";
import { Icon } from "@iconify/react/dist/iconify.js";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { observer } from "mobx-react-lite";
import { headerDataStore } from "@/store/headerDataStore";

export const Header = observer(({ isHidden }: { isHidden: () => boolean }) => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("Visual");

  const handleToggleChange = (toggleValue: string) => {
    setActiveTab(toggleValue);
    headerDataStore.setaudioVisualToggle(toggleValue)
  }

  const handleSearch = () => {
    router.push("/dashboard/searchResults");
  };

  return (
    <div className="border-b border-opacity-30 border-[#F9F7F1] sticky top-0 z-10 bg-black">
      <header
        className={`container flex items-center justify-center mx-auto p-4 gap-2 ${isHidden() ? "px-[112px]" : ""
          }`}
      >
        {isHidden() ? (
          <div className="flex items-center gap-2">
            <div className="h-8 w-auto cursor-pointer">
              <ClikLogo />
            </div>
          </div>
        ) : (
          <div></div>
        )}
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
        <div className="relative w-full">
          <Input
            className="pr-10 border border-[#9B9B9B] !placeholder-[#94A3B8] text-[#94A3B8]"
            placeholder="Type to search..."
          />
          {activeTab === "Audio" && (
            <div className="absolute inset-y-0 right-3 flex items-center cursor-pointer">
              <Icon
                icon="f7:quote-bubble"
                className="h-5 w-5 text-white font-bold"
              />
            </div>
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
            className="text-6xl h-7 w-7 cursor-pointer text-white"
          />
        </Link>
      </header>
    </div>
  );
});
