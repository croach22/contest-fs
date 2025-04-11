import { ENDPOINTS } from "@/app/api/config/endpoints";
import apiService from "./api.service";
import { Asset, UpdatePhotoAlbum } from "@/types/asset";
import { Project } from "@/types/project";

type GetAssetsResponse = {
  message: string;
  data: {
    photos: Asset[];
  };
};

type GetAssetDetailsResponse = {
  message: string;
  data: Asset;
};

class AssetsService {
  async checkAssetUsage(assetId: number): Promise<{ projects: Project[] }> {
    try {
      const res = await apiService.get<{ data: { projects: Project[] } }>(
        `${ENDPOINTS.PHOTO}/${assetId}/usage`,
      );

      if (res.data && res.data.data) {
        return { projects: res.data.data.projects || [] };
      } else {
        return { projects: [] };
      }
    } catch (error) {
      console.error("Error checking asset usage:", error);
      throw error;
    }
  }

  async getAlbums(organizationId: string): Promise<Asset[]> {
    const res = await apiService.get<GetAssetsResponse>(ENDPOINTS.PHOTO, {
      orgId: organizationId,
    });
    if (res.data) {
      return res.data.data.photos;
    } else {
      return [];
    }
  }

  async getAssetById(assetId: number) {
    const res = await apiService.get<GetAssetDetailsResponse>(
      `${ENDPOINTS.PHOTO}/${assetId}`,
    ); // Why details? It should be a GET /album/:id
    return res.data?.data;
  }

  async updateAsset(assetId: number, assetData: UpdatePhotoAlbum) {
    const res = await apiService.patch<GetAssetDetailsResponse>(
      `${ENDPOINTS.PHOTO}/${assetId}`,
      assetData,
    );
    return res.data?.data;
  }

  async deleteAsset(photoId: number) {
    try {
      // verify asset exists
      const asset = await this.getAssetById(photoId);
      if (!asset) {
        return { success: false, error: "Asset not found" };
      }

      // check asset usage in projects
      const { projects } = await this.checkAssetUsage(photoId);

      // If the asset is being used, provide that information
      if (projects.length > 0) {
        return {
          success: false,
          error: "The asset is being used in projects",
          usedInProjects: projects,
        };
      }

      // If the asset is not being used, proceed with deletion
      const res = await apiService.delete(`${ENDPOINTS.PHOTO}/${photoId}`);

      if (!res.error) {
        return { success: true };
      } else {
        return {
          success: false,
          error: res.error || "Error deleting asset",
        };
      }
    } catch (error) {
      console.error("Error deleting asset:", error);
      return {
        success: false,
        error: "Error processing request",
        details: error instanceof Error ? error.message : String(error),
      };
    }
  }
}

const assetsService = new AssetsService();
export default assetsService;
