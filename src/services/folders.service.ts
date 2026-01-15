import { ENDPOINTS } from "@/app/api/config/endpoints";
import apiService from "./api.service";
import { Album, CreateAlbum, MoveToAlbum, UpdateAlbum } from "@/types/album";
import { Asset } from "@/types/asset";

type GetFoldersResponse = {
  message: string;
  data: {
    folders: Album[];
    photos: Asset[];
  };
};

type GetFolderDetailsResponse = {
  message: string;
  data: Album[];
};

type CreateFolderResponse = {
  message: string;
  data: Album;
};

class FoldersService {
  async getAlbums(
    organizationId: string,
    skipEmpty: boolean = false,
  ): Promise<Album[]> {
    const params: Record<string, string | boolean> = {
      orgId: organizationId,
      ...(skipEmpty && { skipEmpty: true }),
    };
    const res = await apiService.get<GetFoldersResponse>(
      ENDPOINTS.ALBUM,
      params,
    );
    if (res.data) {
      return res.data.data.folders;
    } else {
      return [];
    }
  }

  async getFolderById(folderId: number) {
    const res = await apiService.get<GetFolderDetailsResponse>(
      `${ENDPOINTS.ALBUM}/${folderId}/details`,
    ); // Why details? It should be a GET /album/:id
    return res.data?.data[0];
  }

  async createFolder(folderData: CreateAlbum) {
    const res = await apiService.post<CreateFolderResponse>(
      ENDPOINTS.ALBUM,
      folderData,
    );
    return res.data?.data;
  }

  async updateFolder(folderId: number, folderData: UpdateAlbum) {
    const res = await apiService.put<CreateFolderResponse>(
      `${ENDPOINTS.ALBUM}/${folderId}`,
      folderData,
    );
    return res.data?.data;
  }

  async moveToFolder(folderData: MoveToAlbum) {
    const res = await apiService.put<Album>(`${ENDPOINTS.ALBUM}`, folderData);
    return res.data;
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
