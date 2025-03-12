"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import ClikLogo from "../clicklogo";
import { OrganizationSwitcher, SignOutButton, useUser } from "@clerk/nextjs";
import { SidebarBody, SidebarLink, Sidebar, useSidebar } from ".";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Icon } from "@iconify/react/dist/iconify.js";
import { Button } from "../ui/button";
import { Accordion } from "../ui/accordion";
import { Folder } from "@/types/folder";

interface Links {
  label: string;
  href?: string;
  icon: React.ReactNode;
  subLinks?: Links[];
}

interface SidebarLayoutProps {
  children: React.ReactNode;
  folders: Folder[];
  hidden?: boolean;
  mobile?: boolean;
}

export function SidebarLayout({
  children,
  folders,
  hidden,
  mobile = true,
}: Readonly<SidebarLayoutProps>) {
  const [open, setOpen] = useState(false);
  const { user } = useUser();

  const mapFoldersToSubLinks = (folders: Folder[]): Links[] => {
    return folders.map((folder) => ({
      label: folder.name,
      href: `/dashboard/${folder.id}`,
      icon: (
        <Icon
          icon="ri:folder-3-line"
          className="text-neutral-200 size-5 flex-shrink-0"
        />
      ),
      subLinks: mapFoldersToSubLinks(folder.other_albums ?? []),
    }));
  };
  const links: Links[] = [
    ...(user?.publicMetadata.projects
      ? [
          {
            label: "My Projects",
            href: "/projects",
            icon: (
              <Icon
                icon="bi:film"
                className="text-neutral-200 size-5 flex-shrink-0"
              />
            ),
          },
        ]
      : []),
    ...mapFoldersToSubLinks(folders),
  ];

  return (
    <div
      className={cn(
        "flex flex-col md:flex-row items-center bg-neutral-200 w-full flex-1 mx-auto overflow-hidden",
        "h-screen",
      )}
    >
      <Sidebar open={open} setOpen={setOpen}>
        <SidebarBody
          mobile={mobile}
          className={cn("justify-between gap-10", hidden && "hidden")}
        >
          {/* Top portion */}
          <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
            {open ? <Logo /> : <LogoIcon />}

            {/* 
              Wrap all top-level links in a single Accordion.
              type="multiple" allows multiple expanded items at once.
            */}
            <Accordion type="multiple" className="mt-8 flex flex-col gap-2">
              {links.map((link, idx) => (
                <SidebarLink key={idx} link={link} />
              ))}
            </Accordion>
          </div>

          {/* Bottom portion (Org switcher, etc.) */}
          <SidebarFooter />
        </SidebarBody>
        <div className="flex-1 flex flex-col overflow-x-hidden h-full">
          {children}
        </div>
      </Sidebar>
    </div>
  );
}

export const Logo = () => {
  return (
    <Link
      href="/dashboard"
      className="font-normal flex space-x-2 items-center text-sm text-black py-1 relative z-20"
    >
      <motion.span
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="font-medium w-12 h-12 whitespace-pre"
      >
        <ClikLogo />
      </motion.span>
    </Link>
  );
};

export const LogoIcon = () => {
  return (
    <Link
      href="/dashboard"
      className="font-normal flex space-x-2 items-center text-sm text-black py-1 relative z-20"
    >
      <motion.span
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="font-medium w-8 h-8 whitespace-pre"
      >
        <ClikLogo />
      </motion.span>
    </Link>
  );
};

const SidebarFooter = () => {
  const sidebar = useSidebar();
  return (
    <div
      className={cn(
        "flex flex-col justify-center gap-4 overflow-hidden items-baseline",
        sidebar.open ? "max-w-[200px]" : "max-w-[60px]",
      )}
    >
      <OrganizationSwitcher
        hidePersonal={true}
        appearance={{
          elements: {
            organizationSwitcherTrigger: "text-white px-0",
            organizationPreviewAvatarBox: "w-6 h-6",
          },
        }}
        afterSelectOrganizationUrl={"/dashboard"}
      />
      <Dialog>
        <DialogTrigger asChild>
          <div className="flex items-center cursor-pointer mb-8 ml-2">
            <Icon
              icon="ri:logout-circle-r-line"
              className="h-5 w-5 mr-3 text-white"
            />
            <motion.span
              animate={{
                display: sidebar.open ? "inline-block" : "none",
                opacity: sidebar.open ? 1 : 0,
              }}
              className="text-sm whitespace-pre text-white"
            >
              Logout
            </motion.span>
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
            <DialogClose>
              <Button
                className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
                variant="ghost"
              >
                Cancel
              </Button>
            </DialogClose>

            <DialogClose>
              <SignOutButton>
                <Button
                  className="bg-white text-black rounded-md py-2 hover:bg-white"
                  variant="ghost"
                >
                  Logout
                </Button>
              </SignOutButton>
            </DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
