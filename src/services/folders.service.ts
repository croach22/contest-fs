import { ENDPOINTS } from '@/app/api/config/endpoints';
import apiService from './api.service';
import { Album } from '@/types/album';
import { Asset } from '@/types/asset';

type GetFoldersResponse = {
  message: string;
  data: {
    folders: Album[];
    photos: Asset[];
  };
}

type GetFolderDetailsResponse = {
  message: string;
  data: Album[];
}

class FoldersService {
  async getAlbums(organizationId: string): Promise<Album[]> {
    const res = await apiService.get<GetFoldersResponse>(ENDPOINTS.ALBUM, { orgId: organizationId });
    if (res.data) {
      return res.data.data.folders
    } else {
      return [];
    }
  }

  async getFolderById(folderId: number) {
    const res = await apiService.get<GetFolderDetailsResponse>(`${ENDPOINTS.ALBUM}/${folderId}/details`); // Why details? It should be a GET /album/:id
    return res.data?.data[0];
  }

  async deleteFolder(folderId: number) {
    const res = await apiService.delete(`${ENDPOINTS.ALBUM}/${folderId}`);
    if (res.data) {
      return res.data;
    } else {
      return null;
    }
  }

}

const foldersService = new FoldersService();
export default foldersService;