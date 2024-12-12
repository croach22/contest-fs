/* eslint-disable @typescript-eslint/no-explicit-any */
import { makeAutoObservable } from "mobx";
import {
  deletePhotho,
  movePhotoData,
  updatePhoto,
} from "@/app/api/services/photo";
import { UpdatePhotoAlbum } from "@/types/videoItem";
import { Album, CreateAlbum } from "@/types/album";
import getAlbum, {
  createAlbum,
  deleteAlbum,
  getSelectedFolderDetails,
  mergeAlbumFolder,
  updateAlbum,
} from "@/app/api/services/album";

class AlbumsFolderStore {
  albums: Album[] = [];
  loading = false;
  error: string | null = null;
  selectedAlbumId: number | null = null;
  selectedFolderId: number | null = null;
  selectedFolderName: string = "";
  selectedAlbumDetails: any = [];
  tempFileUploadLoading: boolean = true;
  tempFileLoading: boolean = false;

  constructor() {
    makeAutoObservable(this);
  }

  setSelectedAlbumId = (albumId: number | null) => {
    this.selectedAlbumId = albumId;
  };

  setTempFileLoading = (isBoolean: boolean) => {
    this.tempFileLoading = isBoolean;
  };

  setSelectedFolderId = (folderId: number) => {
    this.selectedFolderId = folderId;
  };

  setSelectedFolderName = (folderName: string) => {
    this.selectedFolderName = folderName;
  };

  setTempFileUploadLoading = (isBoolean: boolean) => {
    this.tempFileUploadLoading = isBoolean;
  };

  fetchAlbums = async (organizationId: string | undefined) => {
    if (!organizationId) return;
    this.loading = true;
    this.error = null;
    try {
      await getAlbum(
        organizationId,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (res: { data: { folders: any } }) => {
          this.albums = res.data.folders;
        },
        () => {
          this.error = "Error fetching albums";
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
        () => {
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
    onError: () => void,
  ) => {
    this.loading = true;
    this.error = null;

    try {
      await updateAlbum(
        albumData,
        () => {
          onSuccess();
        },
        () => {
          onError();
        },
      );
    } catch (error) {
      this.error = "An unexpected error occurred while updating the album";
      console.error(
        "An unexpected error occurred while updating the album:",
        error,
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
        () => {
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
        () => {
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

  updatePhotoAlbum = async (
    albumData: UpdatePhotoAlbum,
    fileId: number,
    onSuccess: () => void,
    onError: () => void,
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
        },
      );
    } catch (error) {
      this.error = "An unexpected error occurred while updating the album";
      console.error(
        "An unexpected error occurred while updating the album:",
        error,
      );
    } finally {
      this.loading = false;
    }
  };

  fetchSelectedFolderDetails = async (albumId: number | null | string) => {
    if (!albumId) return;
    this.loading = true;
    this.error = null;
    try {
      await getSelectedFolderDetails(
        albumId,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (res: { data: { folders: any } }) => {
          this.selectedAlbumDetails = res.data;
        },
        () => {
          this.error = "Error fetching albums";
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

  mergeAlbum = async (
    destinationAlbumId: number,
    sourceAlbumId: number,
    onSuccess: () => void,
    onError: () => void,
  ) => {
    this.loading = true;
    this.error = null;

    try {
      await mergeAlbumFolder(
        destinationAlbumId,
        sourceAlbumId,
        () => {
          onSuccess();
        },
        () => {
          onError();
        },
      );
    } catch (error) {
      this.error = "An unexpected error occurred while moving the album";
      console.error(
        "An unexpected error occurred while moving the album:",
        error,
      );
      onError();
    } finally {
      this.loading = false;
    }
  };

  get totalLengthCount() {
    const item = this.selectedAlbumDetails[0];
    return item?.other_albums?.length + item?.photos?.length;
  }
}

export const albumsFolderStore = new AlbumsFolderStore();
export default AlbumsFolderStore;
