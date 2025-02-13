"use client";
import { Album } from '@/types/album';
import { NewSidebar } from './new-layout';

const HomePageLayout = ({ children, folders }: { children: React.ReactNode, folders: Album[] }) => {
  return (
    <NewSidebar folders={folders}>
        {children}
    </NewSidebar>
  );
};

export default HomePageLayout;
