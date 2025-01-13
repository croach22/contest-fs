export interface SidebarProps {
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
  isHidden: () => boolean;
}

export interface HeaderProps {
  isSidebarOpen: boolean;
  isHidden: () => boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
}
