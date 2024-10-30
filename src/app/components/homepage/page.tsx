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
} from "../../../components/ui/accordion"; // Adjust the import path as needed

// Define Folder type for folders and nested albums
interface Folder {
  id: number;
  name: string;
  other_albums?: Folder[];
}

// FolderAccordion Component
interface FolderAccordionProps {
  folder: Folder;
  nested?: boolean;
}

const FolderAccordion: React.FC<FolderAccordionProps> = ({ folder, nested }) => {
  return (
    <Accordion type="multiple" className="w-full">
      <AccordionItem value={String(folder.id)} className="w-full">
        <AccordionTrigger
          className={`flex items-center justify-between cursor-pointer ${
            nested ? "ml-4" : "mb-2"
          } py-2 px-2 hover:bg-gray-700 rounded-lg`}
        >
          <div className="flex items-center gap-2">
            <Icon icon="mdi-light:folder" className="h-5 w-5 text-white" />
            <span className="text-white text-base">
              {folder.name.length > 12 ? `${folder.name.slice(0, 12)}...` : folder.name}
            </span>
          </div>
        </AccordionTrigger>
        <AccordionContent className="ml-6 mt-2">
          {folder.other_albums && folder.other_albums.length > 0 && (
            <div className="pl-2">{renderFolders(folder.other_albums, true)}</div>
          )}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
};

// Helper function to render nested folders
const renderFolders = (folders: Folder[], nested = false) => {
  return folders?.map((folder) => (
    <FolderAccordion folder={folder} nested={nested} key={folder.id} />
  ));
};

// Main HomePageLayout Component
const HomePageLayout = ({ children }) => {
  return (
    <div className="flex">
      <Sidebar />
      <div className="flex-1">
        <Header />
        <main className="container mx-auto p-4">{children}</main>
      </div>
    </div>
  );
};

// Sidebar Component
const Sidebar = () => {
  // Sample folder data for demonstration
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
          <div className="border-r h-9 border-[1px] mx-2"></div>
          <div className="text-3xl cursor-pointer text-white">LOGO</div>
        </div>

        {/* Main Accordion for All Content */}
        <Accordion type="multiple" className="w-full">
          <AccordionItem value="all-content" className="w-full">
            <AccordionTrigger className="flex items-center justify-between py-2 px-2 mb-2 hover:bg-gray-700 rounded-lg">
              <div className="flex items-center gap-2">
                <Icon icon="mdi-light:folder" className="h-5 w-5 text-white" />
                <span className="text-white text-base">All Content</span>
              </div>
            </AccordionTrigger>

            <AccordionContent className="ml-6 mt-2">
              {/* "Recent Photos" */}
              <div className="flex items-center mb-4 cursor-pointer">
                <Icon icon="mingcute:time-line" className="h-5 w-5 text-white mr-2" />
                <span className="text-white text-base">Recent Photos</span>
              </div>

              {/* Render FolderAccordion with nested folders */}
              {renderFolders(folders)}

              {/* "Create New Folder" option */}
              <div className="flex items-center mt-6 cursor-pointer">
                <Icon icon="mdi-light:plus" className="h-5 w-5 text-white mr-2" />
                <span className="text-white text-base">Create New Folder</span>
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>

      <div className="flex items-center cursor-pointer mb-8">
        <Icon icon="ri:logout-circle-r-line" className="h-5 w-5 mr-3 text-white" />
        <span className="text-sm text-white">Logout</span>
      </div>
    </div>
  );
};

// Header Component
const Header = () => {
  const isHidden = () => {
    // Implement the logic to check for hidden routes if needed
  };

  return (
    <div className="border-b border-opacity-30 border-[#F9F7F1] sticky top-0 z-10 bg-black">
      <header className="container flex items-center justify-center mx-auto p-4 gap-2">
        <SearchBar
          className={`${isHidden() ? "invisible" : "mx-4"}`}
          placeholder="Search by keyword"
        />
        <button className="bg-white text-black px-[24px] py-[10px] rounded-md shadow-md">
          Search
        </button>
        <div className="flex space-x-2">
          <Link href="/signup" legacyBehavior>
            <a className="w-auto p-2 px-10 btn border-clik-royce-blue border hidden md:block">
              Signup
            </a>
          </Link>
          <Link href="/login" legacyBehavior>
            <a className="w-auto p-2 px-10 btn btn-blue hidden md:block">
              Login
            </a>
          </Link>
        </div>
      </header>
    </div>
  );
};

export default HomePageLayout;
