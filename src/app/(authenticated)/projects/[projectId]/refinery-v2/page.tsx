import apiService from "@/services/api.service";
import projectsService from "@/services/projects.service";
import foldersService from "@/services/folders.service";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import V2Client from "./client";

const ProjectV2Page = async (
  properties: Readonly<{
    params: { projectId: string[] };
  }>,
) => {
  const { getToken } = await auth();
  await apiService.setAuthToken(await getToken());

  const project = await projectsService.getProjectById(
    Number(properties.params.projectId),
  );
  if (!project) return notFound();

  const folder = await foldersService.getFolderById(project.folder_id);
  if (!folder) return notFound();

  // Render the new NLE with action panel and initial state from project.remotion_metadata
  return <V2Client project={project} folder={folder} />;
};

export default ProjectV2Page;
