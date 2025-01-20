/* eslint-disable @typescript-eslint/no-explicit-any */
import { makeAutoObservable, runInAction } from "mobx";
import { deletePhotho, updatePhoto } from "@/app/api/services/photo";
import { UpdatePhotoAlbum } from "@/types/asset";
import { Album, CreateAlbum } from "@/types/album";
import getAlbum, {
  createAlbum,
  deleteAlbum,
  getSelectedFolderDetails,
  moveAlbums,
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

  setSelectedAlbumId(albumId: number | null) {
    this.selectedAlbumId = albumId;
  }

  setTempFileLoading(isBoolean: boolean) {
    this.tempFileLoading = isBoolean;
  }

  setSelectedFolderId(folderId: number) {
    this.selectedFolderId = folderId;
  }

  setSelectedFolderName(folderName: string) {
    this.selectedFolderName = folderName;
  }

  setTempFileUploadLoading(isBoolean: boolean) {
    this.tempFileUploadLoading = isBoolean;
  }

  setSelectedAlbumDetails(albumDetails: any) {
    this.selectedAlbumDetails = albumDetails;
  }

  setAlbums(albums: Album[]) {
    this.albums = albums;
  }

  async fetchAlbums(organizationId: string | undefined) {
    if (!organizationId) return;
    runInAction(() => {
      this.loading = true;
      this.error = null;
    });

    try {
      await getAlbum(
        organizationId,
        (res: { data: { folders: any } }) => {
          runInAction(() => {
            this.albums = res.data.folders;
          });
        },
        () => {
          runInAction(() => {
            this.error = "Error fetching albums";
          });
        },
      );
    } catch (error) {
      runInAction(() => {
        this.error = "An unexpected error occurred while fetching albums";
      });
      console.error(
        "An unexpected error occurred while fetching albums:",
        error,
      );
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  async createAlbum(
    albumData: CreateAlbum,
    orgId: string | undefined,
    onSuccess: () => void,
    onError: () => void,
  ) {
    runInAction(() => {
      this.loading = true;
      this.error = null;
    });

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
      runInAction(() => {
        this.error = "An unexpected error occurred while creating the album";
      });
      console.error(
        "An unexpected error occurred while creating the album:",
        error,
      );
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  async updateAlbum(
    albumData: Partial<Album>,
    onSuccess: () => void,
    onError: () => void,
  ) {
    runInAction(() => {
      this.loading = true;
      this.error = null;
    });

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
      runInAction(() => {
        this.error = "An unexpected error occurred while updating the album";
      });
      console.error(
        "An unexpected error occurred while updating the album:",
        error,
      );
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  async deleteAlbum(
    albumId: number,
    orgId: string | undefined,
    onSuccess: () => void,
    onError: () => void,
  ) {
    runInAction(() => {
      this.loading = true;
      this.error = null;
    });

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
      runInAction(() => {
        this.error = "An unexpected error occurred while deleting the album";
      });
      console.error(
        "An unexpected error occurred while deleting the album:",
        error,
      );
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  async deletePhotoAlbum(
    photoId: number,
    orgId: string | undefined,
    onSuccess: () => void,
    onError: () => void,
  ) {
    runInAction(() => {
      this.loading = true;
      this.error = null;
    });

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
      runInAction(() => {
        this.error = "An unexpected error occurred while deleting the album";
      });
      console.error(
        "An unexpected error occurred while deleting the album:",
        error,
      );
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  async updatePhotoAlbum(
    albumData: UpdatePhotoAlbum,
    fileId: number,
    onSuccess: () => void,
    onError: () => void,
  ) {
    runInAction(() => {
      this.loading = true;
      this.error = null;
    });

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
      runInAction(() => {
        this.error = "An unexpected error occurred while updating the album";
      });
      console.error(
        "An unexpected error occurred while updating the album:",
        error,
      );
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  async fetchSelectedFolderDetails(albumId: number | null | string) {
    if (!albumId) return;
    runInAction(() => {
      this.loading = true;
      this.error = null;
    });

    try {
      await getSelectedFolderDetails(
        albumId,
        (res: { data: { folders: any } }) => {
          runInAction(() => {
            this.selectedAlbumDetails = res.data;
          });
        },
        () => {
          runInAction(() => {
            this.error = "Error fetching albums";
          });
        },
      );
    } catch (error) {
      runInAction(() => {
        this.error = "An unexpected error occurred while fetching albums";
      });
      console.error(
        "An unexpected error occurred while fetching albums:",
        error,
      );
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  async moveAlbumsAndPhotos(
    organizationId: string | undefined,
    albumId: number,
    albumIds: number[] | undefined,
    photoId: number[],
    onSuccess: () => void,
    onError: () => void,
  ) {
    runInAction(() => {
      this.loading = true;
      this.error = null;
    });

    try {
      await moveAlbums(
        organizationId,
        albumId,
        albumIds,
        photoId,
        () => {
          onSuccess();
        },
        () => {
          onError();
        },
      );
    } catch (error) {
      runInAction(() => {
        this.error = "An unexpected error occurred while moving the photo";
      });
      console.error(
        "An unexpected error occurred while moving the photo:",
        error,
      );
      onError();
    } finally {
      runInAction(() => {
        this.loading = false;
      });
    }
  }

  resetData() {
    runInAction(() => {
      this.albums = [];
      this.selectedAlbumId = null;
      this.selectedFolderId = null;
      this.selectedFolderName = "";
      this.selectedAlbumDetails = [];
      this.tempFileUploadLoading = true;
      this.tempFileLoading = false;
    });
  }

  get totalLengthCount() {
    const item = this.selectedAlbumDetails[0];
    return item?.other_albums?.length + item?.photos?.length;
  }
}

export const albumsFolderStore = new AlbumsFolderStore();
export default AlbumsFolderStore;
