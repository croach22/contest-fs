"use client"
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Icon } from "@iconify/react";
import { PlusIcon } from "@heroicons/react/24/outline";
import ClikLogo from "../clicklogo/page";
import Accordion from "../accordion/page";
import SearchBar from "../searchbar/page";
const HomePageLayout = ({ children }) => {
  // const [isModalOpenLogout, setModalOpenLogout] = useState(false);
  // const [isModalOpenCreateFolder, setModalCreateFolder] = useState(false);
  // const [fileName, setFileName] = useState("");
  // const [error, setError] = useState("");

  // const openModal = () => setModalOpenLogout(true);
  // const closeModal = () => setModalOpenLogout(false);
  // const openModalFolder = () => setModalCreateFolder(true);
  // const closeModalFolder = () => setModalCreateFolder(false);

  return (
    <div className="flex">
      <Sidebar 
        // openModal={openModal} 
        // openModalFolder={openModalFolder} 
      />
      <div className="flex-1">
        <Header />
        <main className="container mx-auto p-4">{children}</main>
      </div>
    </div>
  );
};

// Sidebar Component
const Sidebar = () => {

  return (
    <div className="h-screen flex flex-col justify-between p-4 border-r border-[#F9F7F1] border-opacity-30 sticky top-0 bg-black">
      <div>
        <div className="flex items-center gap-2 mb-8">
          <div 
            // onClick={() => router.push("/")} 
            className="h-8 w-auto cursor-pointer"
          >
            <ClikLogo />
          </div>
          <div className="border-r h-9 border-[1px] mx-2"></div>
          <div className="text-3xl cursor-pointer">LOGO</div>
        </div>
        <Accordion
          title="All Content"
          icon="fa-solid:images"
          content={
            <>
              <div className="flex items-center mb-4 cursor-pointer">
                <Icon icon="mingcute:time-line" className="h-5 w-5 mr-3" />
                <span className="text-base">Recent Photos</span>
              </div>
              <div 
                className="flex items-center cursor-pointer mt-6"
              >
                <PlusIcon className="h-5 w-5 mr-3" />
                <span className="text-sm">Create New Folder</span>
              </div>
            </>
          }
        />
      </div>
      <div 
        className="flex items-center cursor-pointer mb-8"
      >
        <Icon icon="ri:logout-circle-r-line" className="h-5 w-5 mr-3" />
        <span className="text-sm">Logout</span>
      </div>
    </div>
  );
};

// Header Component
const Header = () => {
  // const router = useRouter();

  const isHidden = () => {
    // return (
    //   router.pathname === "/organization/upload" || 
    //   router.pathname === "/videodetails"
    // );
  };

  return (
    <div className="border-b border-opacity-30 border-[#F9F7F1] sticky top-0 z-10 bg-black">
      <header className="container flex items-center justify-center mx-auto p-4 gap-2">
        <SearchBar
          className={`${isHidden()} ? "invisible" : "mx-4"`}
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
