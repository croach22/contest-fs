"use client";
import Link from "next/link";
import { Input } from "../ui/input";
import { Button } from "@/components/ui/button";
import ClikLogo from "../clicklogo";
import { Icon } from "@iconify/react/dist/iconify.js";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import { useRouter } from "next/navigation";

export const Header = ({ isHidden }: { isHidden: () => boolean }) => {
  const router = useRouter();
  const handleSearch = () => {
    router.push("/dashboard/searchResults");
  };

  return (
    <div className="border-b border-opacity-30 border-[#F9F7F1] sticky top-0 z-10 bg-black">
      <header
        className={`container flex items-center justify-center mx-auto p-4 gap-2 ${
          isHidden() ? "px-[112px]" : ""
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
        >
          <TabsList>
            <TabsTrigger value="Visual">Visual</TabsTrigger>
            <TabsTrigger value="Audio">Audio</TabsTrigger>
          </TabsList>
        </Tabs>
        <Input
          className="border border-[#9B9B9B] !placeholder:[#94A3B8] text-[#94A3B8]"
          placeholder="Type to search..."
        />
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
};
