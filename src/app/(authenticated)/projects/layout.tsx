import React from "react";
import { auth } from '@clerk/nextjs/server';
import apiService from '@/services/api.service';
import foldersService from '@/services/folders.service';
import { Album } from '@/types/album';
import { SidebarLayout } from '@/components/sidebar/sidebar-layout';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = async ({ children }) => {
  const { getToken, orgId } = await auth()
  await apiService.setAuthToken(await getToken({ template: 'ClikJWT' }))

  let folders: Album[] = [];
  if (orgId) {
    folders = await foldersService.getAlbums(orgId);
  }

  return <SidebarLayout folders={folders}>
    {children}
  </SidebarLayout>;
};

export default Layout;
