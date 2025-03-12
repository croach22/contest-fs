"use client";

import { Links, Sidebar, SidebarBody, SidebarLink } from "@/components/sidebar";
import { Accordion } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { Album } from "@/types/album";
import { Icon } from "@iconify/react/dist/iconify.js";
import React, { useState } from "react";

interface SmallSidebarProps {
  children: React.ReactNode;
  folders: Album[];
  selectedFolder?: Album;
  setSelectedFolder: (folder: Album) => void;
}

export function SmallSidebar({
  children,
  folders,
  selectedFolder,
  setSelectedFolder,
}: Readonly<SmallSidebarProps>) {
  const [open, setOpen] = useState(false);

  const mapFoldersToSubLinks = (folders: Album[]): Links[] => {
    return folders.map((folder) => ({
      label: folder.name,
      icon: (
        <Icon
          icon="ri:folder-3-line"
          className="text-neutral-200 size-5 flex-shrink-0"
        />
      ),
      onClick: () => setSelectedFolder(folder),
      subLinks: mapFoldersToSubLinks(folder.other_albums ?? []),
      active: selectedFolder?.id === folder.id,
    }));
  };
  const links: Links[] = mapFoldersToSubLinks(folders);

  return (
    <div
      className={cn(
        "flex flex-col md:flex-row items-center bg-neutral-800 w-full flex-1 mx-auto overflow-hidden rounded-md",
        "h-screen",
      )}
    >
      <Sidebar open={open} setOpen={setOpen} animate={false}>
        <SidebarBody
          className="justify-between gap-10 w-[250px]"
          mobile={false}
        >
          <div className="flex flex-col flex-1 overflow-y-auto overflow-x-hidden">
            <Accordion type="multiple" className="flex flex-col gap-2">
              {links.map((link, idx) => (
                <SidebarLink key={idx} link={link} />
              ))}
            </Accordion>
          </div>
        </SidebarBody>
      </Sidebar>

      <div className="flex-1 flex flex-col overflow-x-hidden h-full">
        {children}
      </div>
    </div>
  );
}
