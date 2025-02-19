"use client";
import { usePathname } from "next/navigation";
import { Sidebar } from "../sidebar";
import { Header } from "../header";
import { useState } from "react";
import { Album } from "@/types/album";

const HomePageLayout = ({
  children,
  folders,
}: {
  children: React.ReactNode;
  folders: Album[];
}) => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const pathname = usePathname();

  const isHidden = () => {
    return (
      pathname.startsWith("/dashboard/videoDetails/") ||
      pathname.startsWith("/dashboard/visualVideoDetails")
    );
  };
  return (
    <div className={`flex h-screen bg-black`}>
      <div className={isHidden() ? "hidden" : ""}>
        <Sidebar
          folders={folders}
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          isHidden={isHidden}
        />
      </div>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          isHidden={isHidden}
          setIsSidebarOpen={setIsSidebarOpen}
          isSidebarOpen={isSidebarOpen}
        />
        <main
          className={`flex-1 overflow-y-auto w-full p-4 bg-black main-content ${
            isHidden() ? "md:px-[112px] px-[32px]" : ""
          }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
};

export default HomePageLayout;
