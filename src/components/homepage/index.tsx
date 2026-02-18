"use client";
import { usePathname } from "next/navigation";
import { Header } from "../header";
import { Album } from "@/types/album";
import { SidebarLayout } from "../sidebar/sidebar-layout";

const HomePageLayout = ({
  children,
  folders,
}: {
  children: React.ReactNode;
  folders: Album[];
}) => {
  const pathname = usePathname();

  const isHidden = () => {
    return (
      pathname.startsWith("/dashboard/videoDetails/") ||
      pathname.startsWith("/dashboard/visualVideoDetails")
    );
  };
  return (
    <SidebarLayout folders={folders} hidden={isHidden()} mobile={false}>
      <div className={`flex h-screen bg-neutral-900`}>
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header isHidden={isHidden} />
          <main
            className={`flex-1 overflow-y-auto w-full p-4 bg-neutral-900 main-content ${
              isHidden() ? "md:px-[112px] px-[32px]" : ""
            }`}
          >
            {children}
          </main>
        </div>
      </div>
    </SidebarLayout>
  );
};

export default HomePageLayout;
