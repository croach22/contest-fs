import React from "react";
import { auth } from '@clerk/nextjs/server';
import apiService from '@/services/api.service';
import foldersService from '@/services/folders.service';
import { Album } from '@/types/album';
import { NewHomeLayout } from '@/components/homepage/new-layout';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = async ({ children }) => {
  const { getToken, orgId } = await auth()
  await apiService.setAuthToken(await getToken())

  let folders: Album[] = [];
  if (orgId) {
    folders = await foldersService.getAlbums(orgId);
  }

  return <NewHomeLayout folders={folders}>
    {children}
  </NewHomeLayout>;
};

export default Layout;
