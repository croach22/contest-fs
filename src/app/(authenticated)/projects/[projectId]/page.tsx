import apiService from '@/services/api.service';
import projectsService from '@/services/projects.service';
import { auth } from '@clerk/nextjs/server';
import { notFound } from 'next/navigation';
import ProjectClient from './components/client';
import foldersService from '@/services/folders.service';

const ProjectPage = async (
  properties: Readonly<{
    params: { projectId: string[] };
  }>
) => {
  const { getToken } = await auth()
  await apiService.setAuthToken(await getToken())

  const project = await projectsService.getProjectById(Number(properties.params.projectId));
  if (!project) return notFound();
  console.log(project);
  
  const folder = await foldersService.getFolderById(project.folder_id);
  if (!folder) return notFound();
  return (
    <ProjectClient project={project} folder={folder} />
  )

};

export default ProjectPage;
