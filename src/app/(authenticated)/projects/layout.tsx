import React from "react";
import { auth, currentUser } from '@clerk/nextjs/server';
import apiService from '@/services/api.service';
import foldersService from '@/services/folders.service';
import { Album } from '@/types/album';
import { SidebarLayout } from '@/components/sidebar/sidebar-layout';
import { notFound } from 'next/navigation';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = async ({ children }) => {
  const { getToken, orgId } = await auth()
  const user = await currentUser()

  if (!user?.publicMetadata.projects) return notFound();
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
