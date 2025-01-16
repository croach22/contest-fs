import { API_PATHS } from '@/app/api/config/endpoints';
import fetchProtectedApiCall from '@/app/api/config/fetchProtectedApiCall';

class PhotosService {
  async getPhoto(photoId: number) {
    const url = `${API_PATHS.PHOTO}/${photoId}`;
    const response = await fetchProtectedApiCall(url, 'GET');
    if (response.ok) {
      console.log('response', response.json());
      return response.json();
    }
  }
}

const photosService = new PhotosService();
export default photosService;