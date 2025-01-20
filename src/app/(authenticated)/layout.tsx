import React from "react";
import HomePageLayout from "@/components/homepage";
import { auth } from '@clerk/nextjs/server';
import apiService from '@/services/api.service';
import foldersService from '@/services/folders.service';
import { notFound } from 'next/navigation';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = async ({ children }) => {
  const { getToken, orgId } = await auth()
  await apiService.setAuthToken(await getToken())

  if (!orgId) return notFound();

  const folders = await foldersService.getAlbums(orgId);

  return <HomePageLayout folders={folders ?? []}>
    {children}
  </HomePageLayout>;
};

export default Layout;
