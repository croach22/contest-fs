import { ENDPOINTS } from "@/app/api/config/endpoints";
import apiService from "./api.service";
import { Project, UpdateProject } from "@/types/project";
import { ProjectScenesResponse } from "@/types/scene";

type CreateProjectResponse = {
  message: string;
  data: Project;
};

class ProjectsService {
  async getProjects(organizationId: string): Promise<Project[]> {
    const res = await apiService.get<Project[]>(ENDPOINTS.PROJECT, {
      organization_id: organizationId,
    });
    if (res.data) {
      return res.data;
    } else {
      return [];
    }
  }

  async getProjectById(projectId: number) {
    const res = await apiService.get<Project>(
      `${ENDPOINTS.PROJECT}/${projectId}`,
    );
    return res.data;
  }

  async createProject(projectData: Partial<Project>) {
    const res = await apiService.post<CreateProjectResponse>(
      ENDPOINTS.PROJECT,
      projectData,
    );
    return res.data?.data;
  }

  /*
   * Updates the project with the given projectData.
   * Note, this only does a partial update with the available projectData.
   * Returns the updated project
   */
  async updateProject(projectId: number, projectData: Partial<UpdateProject>) {
    const res = await apiService.patch<CreateProjectResponse>(
      `${ENDPOINTS.PROJECT}/${projectId}`,
      projectData,
    );
    return res.data?.data;
  }

  async replaceProject(projectId: number, projectData: UpdateProject) {
    const res = await apiService.put<CreateProjectResponse>(
      `${ENDPOINTS.PROJECT}/${projectId}`,
      projectData,
    );
    return res.data?.data;
  }

  async deleteProject(projectId: number) {
    const res = await apiService.delete(`${ENDPOINTS.PROJECT}/${projectId}`);
    return res;
  }

  async deleteProjectClips(projectId: number, clipIdsToDelete: number[]) {
    const res = await apiService.post(
      `${ENDPOINTS.PROJECT}/${projectId}/clips/delete`,
      {
        clip_ids: clipIdsToDelete,
      },
    );
    return res.data;
  }

  async getProjectScenes(
    projectId: number,
  ): Promise<ProjectScenesResponse | null> {
    const res = await apiService.get<ProjectScenesResponse>(
      `${ENDPOINTS.PROJECT}/${projectId}/scenes`,
    );
    return res.data || null;
  }

  async createProjectScenes(
    projectId: number,
  ): Promise<ProjectScenesResponse | null> {
    const res = await apiService.post<ProjectScenesResponse>(
      `${ENDPOINTS.PROJECT}/${projectId}/scenes`,
      {},
    );
    return res.data || null;
  }
}

const projectsService = new ProjectsService();
export default projectsService;
