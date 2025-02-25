import apiService from '@/services/api.service';
import projectsService from '@/services/projects.service';
import { Project } from '@/types/project';
import ProjectsPageClient from './client';
import { auth } from '@clerk/nextjs/server';

const ProjectsPage = async () => {
  let projects: Project[] = [];
  const { getToken, orgId } = await auth()
  await apiService.setAuthToken(await getToken())

  if (orgId) {
    projects = await projectsService.getProjects(orgId);
  }

  return <ProjectsPageClient projects={projects} />;
};

export default ProjectsPage;
