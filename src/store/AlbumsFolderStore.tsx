import { makeAutoObservable } from "mobx";
import getAlbum, {
  Album,
  createAlbum,
  CreateAlbum,
  deleteAlbum,
  getAlbumById,
  updateAlbum,
} from "@/app/api/services/album";
import { deletePhotho, movePhotoData, updatePhoto } from "@/app/api/services/photo";

class AlbumsFolderStore {
  albums: Album[] = [];
  loading = false;
  error: string | null = null;
  selectedAlbumId: number | null = null;
  selectedFolderId: number | null = null;
  selectedFolderName: string = "";
  albumsbyID: Album[] = [];

  constructor() {
    makeAutoObservable(this);
  }

  setSelectedAlbumId = (albumId: number | null) => {
    this.selectedAlbumId = albumId;
  };

  setselectedFolderId = (folderId: number) => {
    this.selectedFolderId = folderId;
  };

  setSelectedFolderName = (folderName: string) => {
    this.selectedFolderName = folderName;
  };

  fetchAlbums = async (organizationId: string | undefined) => {
    if (!organizationId) return;
    this.loading = true;
    this.error = null;
    try {
      await getAlbum(
        organizationId,
        (res: { data: { folders: Album[] } }) => {
          this.albums = res.data.folders;
        },
        (err: string) => {
          this.error = "Error fetching albums";
          console.error("Error fetching albums:", err);
        },
      );
    } catch (error) {
      this.error = "An unexpected error occurred while fetching albums";
      console.error(
        "An unexpected error occurred while fetching albums:",
        error,
      );
    } finally {
      this.loading = false;
    }
  };

  createAlbum = async (
    albumData: CreateAlbum,
    orgId: string | undefined,
    onSuccess: () => void,
    onError: () => void,
  ) => {
    this.loading = true;
    this.error = null;

    try {
      await createAlbum(
        albumData,
        async () => {
          onSuccess();
        },
        (err: string) => {
          onError();
        },
      );
    } catch (error) {
      this.error = "An unexpected error occurred while creating the album";
      console.error(
        "An unexpected error occurred while creating the album:",
        error,
      );
    } finally {
      this.loading = false;
    }
  };

  updateAlbum = async (
    albumData: Partial<Album>,
    onSuccess: () => void,
    onError: () => void
  ) => {
    this.loading = true;
    this.error = null;

    try {
      await updateAlbum(
        albumData,
        () => {
          onSuccess();
        },
        (err: string) => {
          onError();
        }
      );
    } catch (error) {
      this.error = "An unexpected error occurred while updating the album";
      console.error(
        "An unexpected error occurred while updating the album:",
        error
      );
    } finally {
      this.loading = false;
    }
  };

  deleteAlbum = async (
    albumId: number,
    orgId: string | undefined,
    onSuccess: () => void,
    onError: () => void,
  ) => {
    this.loading = true;
    this.error = null;

    try {
      await deleteAlbum(
        albumId,
        async () => {
          onSuccess();
        },
        (err: void) => {
          onError();
        },
      );
    } catch (error) {
      this.error = "An unexpected error occurred while deleting the album";
      console.error(
        "An unexpected error occurred while deleting the album:",
        error,
      );
    } finally {
      this.loading = false;
    }
  };

  deletePhotoAlbum = async (
    photoId: number,
    orgId: string | undefined,
    onSuccess: () => void,
    onError: () => void,
  ) => {
    this.loading = true;
    this.error = null;

    try {
      await deletePhotho(
        photoId,
        async () => {
          onSuccess();
        },
        (err: void) => {
          onError();
         this.error = err
          
        },
      );
    } catch (error) {
      this.error = "An unexpected error occurred while deleting the album";
      console.error(
        "An unexpected error occurred while deleting the album:",
        error,
      );
    } finally {
      this.loading = false;
    }
  };

  updatePhotoAlbum = async (
    albumData: Partial<Album>,
    fileId:number,
    onSuccess: () => void,
    onError: () => void
  ) => {
    this.loading = true;
    this.error = null;

    try {
      await updatePhoto(
        albumData,
        fileId,
        () => {
          onSuccess();
        },
        () => {
          onError();
        }
      );
    } catch (error) {
      this.error = "An unexpected error occurred while updating the album";
      console.error(
        "An unexpected error occurred while updating the album:",
        error
      );
    } finally {
      this.loading = false;
    }
  };

  fetchAlbumsbyId = async (albumId: number | null | string) => {
    if (!albumId) return;
    this.loading = true;
    this.error = null;
    try {
      await getAlbumById(
        albumId,
        (res: { data: { folders: Album[] } }) => {
          this.albumsbyID = res.data;
        },
        (err: string) => {
          this.error = "Error fetching albums";
          console.error("Error fetching albums:", err);
        },
      );
    } catch (error) {
      this.error = "An unexpected error occurred while fetching albums";
      console.error(
        "An unexpected error occurred while fetching albums:",
        error,
      );
    } finally {
      this.loading = false;
    }
  };

  movePhoto = async (
    organizationId: string | undefined,
    albumId: number,
    photoId: number[],
    onSuccess: () => void,
    onError: () => void,
  ) => {
    this.loading = true;
    this.error = null;

    try {
      await movePhotoData(
        organizationId,
        albumId,
        photoId,
        () => {
          onSuccess();
        },
        () => {
          onError();
        },
      );
    } catch (error) {
      this.error = "An unexpected error occurred while moving the photo";
      console.error(
        "An unexpected error occurred while moving the photo:",
        error,
      );
      onError();
    } finally {
      this.loading = false;
    }
  };
}

export const albumsFolderStore = new AlbumsFolderStore();
export default AlbumsFolderStore;