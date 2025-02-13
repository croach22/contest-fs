import { ENDPOINTS } from '@/app/api/config/endpoints';
import apiService from './api.service';
import { Project } from '@/types/project';

type GetProjectDetailsResponse = {
  message: string;
  data: Project[];
}


class ProjectsService {
  async getProjects(organizationId: string): Promise<Project[]> {
    const res = await apiService.get<Project[]>(ENDPOINTS.PROJECT, { organizationId: organizationId });
    if (res.data) {
      return res.data;
    } else {
      return [];
    }
  }

  async getProjectById(projectId: number) {
    const res = await apiService.get<Project>(`${ENDPOINTS.PROJECT}/${projectId}`);
    return res.data;
  }

  async createProject(projectData: Partial<Project>) {
    const res = await apiService.post<GetProjectDetailsResponse>(ENDPOINTS.PROJECT, projectData);
    console.log(res);
    return res.data;
  }
  async updateProject(projectId: number, projectData: Partial<Project>) {
    const res = await apiService.patch<GetProjectDetailsResponse>(`${ENDPOINTS.PROJECT}/${projectId}`, projectData);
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