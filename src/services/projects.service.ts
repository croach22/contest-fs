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

  async updateProjectPartial(projectId: number, projectData: Partial<UpdateProject>) {
    const res = await apiService.patch<CreateProjectResponse>(
      `${ENDPOINTS.PROJECT}/${projectId}`,
      projectData,
    );
    return res.data?.data;
  }

  async updateProject(projectId: number, projectData: UpdateProject) {
    const res = await apiService.put<CreateProjectResponse>(
      `${ENDPOINTS.PROJECT}/${projectId}`,
      projectData,
    );
    return res.data?.data;
  } 

  async deleteAsset(projectId: number) {
    const res = await apiService.delete(`${ENDPOINTS.PROJECT}/${projectId}`);
    if (!res.error) {
      return true;
    } else {
      return false;
    }
  }
}

const projectsService = new ProjectsService();
export default projectsService;
