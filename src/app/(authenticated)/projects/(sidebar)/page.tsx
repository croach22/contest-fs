import apiService from "@/services/api.service";
import projectsService from "@/services/projects.service";
import { Project } from "@/types/project";
import ProjectsPageClient from "./components/client";
import { auth } from "@clerk/nextjs/server";
import NoAccess from "@/components/no-access";

const ProjectsPage = async () => {
  let projects: Project[] = [];
  const { getToken, orgId } = await auth();
  await apiService.setAuthToken(await getToken());

  if (orgId) {
    projects = await projectsService.getProjects(orgId);
  }

  if (orgId != null) {
    return <ProjectsPageClient projects={projects} organizationId={orgId} />;
  }

  return <NoAccess text="You do not have access to any projects" />;
};

export default ProjectsPage;
