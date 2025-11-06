import apiService from "@/services/api.service";
import projectsService from "@/services/projects.service";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import ProjectClient from "./components/client";
import V2Client from "./refinery-v2/client";
import foldersService from "@/services/folders.service";

// Check if project was created after threshold (hack)
function isProjectCreatedAfterThreshold(createdTime: string): boolean {
  const createdDate = new Date(createdTime);
  const threshold = new Date("2025-11-06T17:00:00Z");
  return createdDate >= threshold;
}

const ProjectPage = async (
  properties: Readonly<{
    params: { projectId: string[] };
    searchParams?: { [key: string]: string | string[] | undefined };
  }>,
) => {
  const { getToken } = await auth();
  await apiService.setAuthToken(await getToken());

  const editorParam = properties.searchParams?.editor;
  const editorValue = Array.isArray(editorParam) ? editorParam[0] : editorParam;

  const project = await projectsService.getProjectById(
    Number(properties.params.projectId),
  );
  if (!project) return notFound();

  const folder = await foldersService.getFolderById(project.folder_id);
  if (!folder) return notFound();

  // Check for override flag first
  const useV2Editor =
    editorValue === "v2" ||
    (editorValue !== "v1" &&
      isProjectCreatedAfterThreshold(project.created_time));

  if (useV2Editor) {
    return (
      <div className="flex-1 flex flex-col overflow-x-hidden h-screen">
        <V2Client project={project} folder={folder} />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-x-hidden h-screen">
      <ProjectClient project={project} folder={folder} />
    </div>
  );
};

export default ProjectPage;
