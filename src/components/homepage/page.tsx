"use client";
import Link from "next/link";
import { Icon } from "@iconify/react";
import ClikLogo from "../clicklogo/page";
import SearchBar from "../searchbar/page";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "../ui/accordion";
import { Button } from "@/components/ui/button";
import { SignOutButton } from "@clerk/nextjs";
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "../ui/dialog";

interface Folder {
  id: number;
  name: string;
  other_albums?: Folder[];
}

interface FolderAccordionProps {
  folder: Folder;
  nested?: boolean;
}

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
          } py-2 px-2 hover:bg-gray-700 rounded-lg`}
        >
          <div className="flex items-center gap-2">
            <Icon icon="mdi-light:folder" className="h-5 w-5 text-white" />
            <span className="text-white text-base">
              {folder.name.length > 12
                ? `${folder.name.slice(0, 12)}...`
                : folder.name}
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
  return (
    <div className="flex h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto container mx-auto p-4 bg-black">
          {children}
        </main>
      </div>
    </div>
  );
};

export const Sidebar = () => {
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

  return (
    <div className="h-screen flex flex-col justify-between p-4 border-r border-[#F9F7F1] border-opacity-30 sticky top-0 bg-black">
      <div>
        <div className="flex items-center gap-2 mb-8">
          <div className="h-8 w-auto cursor-pointer">
            <ClikLogo />
          </div>
        </div>

        <Accordion type="multiple" className="w-full">
          <AccordionItem value="all-content" className="w-full">
            <AccordionTrigger className="flex items-center justify-between py-2 px-2 hover:bg-gray-700 rounded-lg">
              <div className="flex items-center gap-2.5">
                <Icon icon="entypo:images" className="h-5 w-5 text-white" />
                <span className="text-white text-base">All Content</span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="ml-6 mt-2">
              <div className="flex items-center ml-2 mb-2 cursor-pointer">
                <Icon
                  icon="mingcute:time-line"
                  className="h-5 w-5 text-white mr-2"
                />
                <span className="text-white text-base">Recent Photos</span>
              </div>

              {renderFolders(folders)}
              <Dialog>
                <DialogTrigger asChild>
                  <div className="flex items-center  ml-2 mt-2 cursor-pointer">
                    <Icon
                      icon="mdi-light:plus"
                      className="h-5 w-5 text-white mr-2"
                    />
                    <span className="text-white text-base">
                      Create New Folder
                    </span>
                  </div>
                </DialogTrigger>
                <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
                  <DialogHeader>
                    <DialogTitle className="text-center text-xl font-semibold mb-4">
                      CREATE A NEW FOLDER
                    </DialogTitle>
                  </DialogHeader>
                  <div className="mb-6">
                    <input
                      type="text"
                      placeholder="New Folder"
                      className="w-full bg-gray-800 text-white placeholder-gray-400 p-2 rounded focus:outline-none focus:ring-2 focus:ring-gray-700"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                  <DialogClose asChild>
                    <Button
                      variant="ghost"
                      className="bg-[#9B9B9B] text-white rounded-md py-2 hover:bg-[#9B9B9B]"
                    >
                      Cancel
                    </Button>
                    </DialogClose>
                    <DialogClose asChild>
                    <Button className="bg-white text-black rounded-md py-2">
                      Continue
                    </Button>
                    </DialogClose>
                  </div>
                </DialogContent>
              </Dialog>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      <div className="flex items-center cursor-pointer mb-8">
        <Icon
          icon="ri:logout-circle-r-line"
          className="h-5 w-5 mr-3 text-white"
        />
        <SignOutButton>
          <span className="text-sm text-white">Logout</span>
        </SignOutButton>
      </div>
    </div>
  );
};

export const Header = () => {
  return (
    <div className="border-b border-opacity-30 border-[#F9F7F1] sticky top-0 z-10 bg-black">
      <header className="container flex items-center justify-center mx-auto p-4 gap-2">
        <SearchBar
          // className={`${isHidden() ? "invisible" : "mx-4"}`}
          placeholder="Search by keyword"
        />
        <Button
          className="rounded-full bg-white px-[24px] !py-[10px]"
          size="lg"
        >
          Search
        </Button>
        <Button
          asChild
          className="bg-white rounded-full px-[24px] !py-[10px]"
          size="lg"
        >
          <Link href="/user-profile">Profile</Link>
        </Button>
      </header>
    </div>
  );
};

export default HomePageLayout;
