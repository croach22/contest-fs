import { Album } from "./album";

export interface SidebarProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
  isHidden: () => boolean;
  folders: Album[];
}

export interface HeaderProps {
  isHidden: () => boolean;
}
