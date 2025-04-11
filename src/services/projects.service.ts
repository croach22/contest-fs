import { ENDPOINTS } from "@/app/api/config/endpoints";
import apiService from "./api.service";
import { Project, UpdateProject } from "@/types/project";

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
    try {
      // verify project exists
      const project = await this.getProjectById(projectId);
      if (!project) {
        return { success: false, error: "Project not found" };
      }

      // delete project
      const res = await apiService.delete(`${ENDPOINTS.PROJECT}/${projectId}`);

      if (!res.error) {
        return { success: true, data: project };
      } else {
        return {
          success: false,
          error: res.error || "Error deleting project",
          details:
            "Possible references to assets or clips that prevent deletion",
        };
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      return {
        success: false,
        error: "Error processing request",
        details: error instanceof Error ? error.message : String(error),
      };
    }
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
}

const projectsService = new ProjectsService();
export default projectsService;
