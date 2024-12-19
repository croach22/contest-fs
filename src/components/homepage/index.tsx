"use client";
import { usePathname } from "next/navigation";
import { Sidebar } from "../sidebar";
import { Header } from "../header";

const HomePageLayout = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();

  const isHidden = () => {
    return pathname.startsWith("/dashboard/videoDetails/") || pathname.startsWith("/dashboard/visualVideoDetails");
  };

  return (
    <div className={`flex h-screen bg-black`}>
      <div className={isHidden() ? "hidden" : ""}>
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header isHidden={isHidden} />
        <main
          className={`flex-1 overflow-y-auto w-full p-4 bg-black main-content ${isHidden() ? "px-[112px]" : ""
            }`}
        >
          {children}
        </main>
      </div>
    </div>
  );
};

export default HomePageLayout;
