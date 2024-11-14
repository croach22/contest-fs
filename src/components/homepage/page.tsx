"use client";
import Link from "next/link";
import { Icon } from "@iconify/react";
import ClikLogo from "../clicklogo/page";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "../ui/accordion";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@clerk/nextjs";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { usePathname } from "next/navigation";
import { Folder, FolderAccordionProps } from "@/types/folder";
import { useState } from "react";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import Image from "next/image";
import { Input } from "../ui/input";

const folders: Folder[] = [
  {
    id: 1797,
    name: "click-gallery-1",
    other_albums: [
      {
        id: 1824,
        name: "jalpesh-dev",
        other_albums: [{ id: 1827, name: "jalpesh-dev-1" }],
      },
      { id: 1822, name: "jal-1-children" },
    ],
  },
  { id: 1819, name: "click-gallery-3" },
  { id: 1794, name: "click-jalpesh" },
];

const FolderAccordion: React.FC<FolderAccordionProps> = ({
  folder,
  nested,
}) => {
  return (
    <Accordion type="multiple" className="w-full">
      <AccordionItem value={String(folder.id)} className="w-full">
        <AccordionTrigger
          className={`flex items-center justify-between cursor-pointer ${
            nested ? "ml-2" : "mb-0"
          } py-2 px-2 hover:bg-[#393939] rounded-lg`}
        >
          <div className="flex items-center gap-2">
            <Icon
              icon="material-symbols:folder-outline"
              className="h-5 w-5 text-white"
            />
            <span className="text-white text-base truncate max-w-[3rem] sm:max-w-[6rem] md:max-w-[8rem] lg:max-w-[12rem]">
              {folder.name}
            </span>
          </div>
        </AccordionTrigger>
        {folder.other_albums && folder.other_albums.length > 0 && (
          <AccordionContent className="ml-2">
            <div className="pl-2">
              {renderFolders(folder.other_albums, true)}
            </div>
          </AccordionContent>
        )}
      </AccordionItem>
    </Accordion>
  );
};

const renderFolders = (folders: Folder[], nested = false) => {
  return folders?.map((folder) => (
    <FolderAccordion folder={folder} nested={nested} key={folder.id} />
  ));
};

const HomePageLayout = ({ children }: { children: React.ReactNode }) => {
  const pathname = usePathname();

  const isHidden = () => {
    return pathname === "/dashboard/videoDetails";
  };

  return (
    <div className={`flex h-screen bg-black`}>
      <div className={isHidden() ? "hidden" : ""}>
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header isHidden={isHidden} />
        <main
          className={`flex-1 overflow-y-auto w-full p-4 bg-black main-content ${isHidden() ? "px-[112px]" : ""}`}
        >
          {children}
        </main>
      </div>
    </div>
  );
};

export const Sidebar = () => {
  const [fileName, setFileName] = useState<string>("");

  const handleSubmitCreateFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fileName) {
      alert("Filename should be not blank");
    }
    // will implement later
    // const createAlbumRequestData = {
    //   name: fileName,
    //   // organization_id: userStore.organizationId,
    //   // user_id: userStore.userId,
    //   parent_album_id: albumsFolderStore.selectedAlbumId ? albumsFolderStore.selectedAlbumId : null,
    // };

    // albumsFolderStore.createAlbum(
    //   createAlbumRequestData,
    //   userStore.organizationId,
    //   () => {
    //     // fetchOrganizationContent(userStore.organizationId, page, sortOrder);
    //     // if (userStore.organizationId) {
    //     //   albumsFolderStore.fetchAlbums(userStore.organizationId);
    //     // }
    //     // albumsFolderStore.fetchAlbumsbyId(albumsFolderStore.selectedAlbumId || folderListid)
    //     // setFileName("");
    //   },
    //   () => console.log("err")
    // );
  };

  return (
    <div className="h-screen flex flex-col justify-between p-4 border-r border-[#F9F7F1] border-opacity-30 sticky top-0 bg-black min-w-[228px]">
      <div>
        <div className="flex items-center gap-2 mb-8">
          <div className="h-8 w-auto cursor-pointer">
            <ClikLogo />
          </div>
        </div>
        <Accordion type="multiple" className="w-full">
          <AccordionItem value="all-content" className="w-full">
            <AccordionTrigger className="flex items-center justify-between py-2 px-2 hover:bg-[#393939] rounded-lg">
              <div className="flex items-center gap-2.5">
                <Icon icon="entypo:images" className="h-5 w-5 text-white" />
                <span className="text-white text-sm">All Content</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="ml-6 mt-2">
              {renderFolders(folders)}
              <Dialog>
                <DialogTrigger
                  asChild
                  className="hover:bg-[#393939] rounded-md p-2"
                >
                  <div className="flex items-center cursor-pointer">
                    <Icon
                      icon="mdi:plus"
                      className="h-5 w-5 text-white mr-2 !font-extrabold"
                    />
                    <span className="text-white text-sm">
                      Create new folder
                    </span>
                  </div>
                </DialogTrigger>
                <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
                  <DialogHeader>
                    <DialogTitle className="text-left text-xl font-semibold mb-4">
                      Create a new folder
                    </DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleSubmitCreateFile}>
                    <div className="mb-6">
                      <input
                        type="text"
                        placeholder="New Folder"
                        name="fileName"
                        className="w-full bg-black text-white p-2 rounded border-[#9B9B9B] border focus:outline-none"
                        value={fileName}
                        onChange={(e) => setFileName(e.target.value)}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <DialogClose asChild>
                        <Button
                          variant="ghost"
                          className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
                        >
                          Cancel
                        </Button>
                      </DialogClose>
                      <DialogClose asChild>
                        <Button
                          className="bg-white text-black rounded-md py-2"
                          type="submit"
                        >
                          Continue
                        </Button>
                      </DialogClose>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
      <div>
        <Dialog>
          <DialogTrigger asChild>
            <div className="flex items-center cursor-pointer mb-8 ml-2">
              <Icon
                icon="ri:logout-circle-r-line"
                className="h-5 w-5 mr-3 text-white"
              />
              <span className="text-sm text-white">Logout</span>
            </div>
          </DialogTrigger>

          <DialogContent className="max-w-sm bg-black text-white rounded-lg p-6 shadow-lg">
            <DialogHeader>
              <DialogTitle className="text-xl font-semibold mb-4">
                Confirm Logout
              </DialogTitle>
            </DialogHeader>
            <p className="text-sm mb-6">Are you sure you want to log out?</p>

            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button
                  variant="ghost"
                  className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
                >
                  Cancel
                </Button>
              </DialogClose>

              <DialogClose asChild>
                <SignOutButton>
                  <Button className="bg-white text-black rounded-md py-2">
                    Logout
                  </Button>
                </SignOutButton>
              </DialogClose>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export const Header = ({ isHidden }) => {
  return (
    <div className="border-b border-opacity-30 border-[#F9F7F1] sticky top-0 z-10 bg-black">
      <header
        className={`container flex items-center justify-center mx-auto p-4 gap-2 ${isHidden() ? "px-[112px]" : ""}`}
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
        <Input
          className="border border-[#9B9B9B] !placeholder:[#94A3B8] text-[#94A3B8]"
          placeholder="2345 items to search"
        />
        <Button className="rounded-md bg-white px-[24px] !py-[10px]" size="lg">
          Search
        </Button>
        <Button
          asChild
          className="bg-white rounded-md px-[24px] !py-[10px]"
          size="lg"
        >
          <Link href="/user-profile">Profile</Link>
        </Button>
      </header>
    </div>
  );
};

export default HomePageLayout;
