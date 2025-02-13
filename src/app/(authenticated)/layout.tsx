import React from "react";
import HomePageLayout from "@/components/homepage";
import { auth } from '@clerk/nextjs/server';
import apiService from '@/services/api.service';
import foldersService from '@/services/folders.service';
import { Album } from '@/types/album';
import projectsService from '@/services/projects.service';
import { Project } from '@/types/project';

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = async ({ children }) => {
  const { getToken, orgId } = await auth()
  await apiService.setAuthToken(await getToken())

  let folders: Album[] = [];
  let projects: Project[] = [];
  if (orgId) {
    folders = await foldersService.getAlbums(orgId);
    projects = await projectsService.getProjects(orgId);
  }

  console.log(projects);
  
  return <HomePageLayout folders={folders}>
    {children}
  </HomePageLayout>;
};

export default Layout;
