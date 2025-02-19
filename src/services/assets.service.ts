import { ENDPOINTS } from "@/app/api/config/endpoints";
import apiService from "./api.service";
import { Asset, UpdatePhotoAlbum } from "@/types/asset";

type GetAssetsResponse = {
  message: string;
  data: {
    photos: Asset[];
  };
};

type GetAssetDetailsResponse = {
  message: string;
  data: Asset[];
};

class AssetsService {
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
      `${ENDPOINTS.PHOTO}/${assetId}/details`,
    ); // Why details? It should be a GET /album/:id
    return res.data?.data[0];
  }

  async updateAsset(assetId: number, assetData: UpdatePhotoAlbum) {
    const res = await apiService.patch<GetAssetDetailsResponse>(
      `${ENDPOINTS.PHOTO}/${assetId}`,
      assetData,
    );
    return res.data?.data;
  }

  async deleteAsset(photoId: number) {
    const res = await apiService.delete(`${ENDPOINTS.PHOTO}/${photoId}`);
    if (!res.error) {
      return true;
    } else {
      return false;
    }
  }
}

const assetsService = new AssetsService();
export default assetsService;
