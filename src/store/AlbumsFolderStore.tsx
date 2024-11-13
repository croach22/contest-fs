import { makeAutoObservable } from "mobx";
import getAlbum, { Album } from "@/app/api/services/album";

class AlbumsFolderStore {
  albums: Album[] = [];
  loading = false;
  error: string | null = null;
  selectedAlbumId: number | null = null; 
  albumsbyID : Album[] = [];
  
  constructor() {
    makeAutoObservable(this);
  }

  setSelectedAlbumId = (albumId: number) => {
    this.selectedAlbumId = albumId;   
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
        }
      );
    } catch (error) {
      this.error = "An unexpected error occurred while fetching albums";
      console.error(
        "An unexpected error occurred while fetching albums:",
        error
      );
    } finally {
      this.loading = false;
    }
  };

//   createAlbum = async (
//     albumData: CreateAlbum,
//     orgId: string | undefined,
//     onSuccess: () => void,
//     onError: () => void
//   ) => {
//     this.loading = true;
//     this.error = null;

//     try {
//       await createAlbum(
//         albumData,
//         async () => {
//           await this.fetchAlbums(orgId);
//           onSuccess();
//         },
//         (err: string) => {
//           onError();
//         }
//       );
//     } catch (error) {
//       this.error = "An unexpected error occurred while creating the album";
//       console.error(
//         "An unexpected error occurred while creating the album:",
//         error
//       );
//     } finally {
//       this.loading = false;
//     }
//   };

//   updateAlbum = async (
//     albumData: Partial<Album>,
//     onSuccess: () => void,
//     onError: () => void
//   ) => {
//     this.loading = true;
//     this.error = null;

//     try {
//       await updateAlbum(
//         albumData,
//         () => {
//           onSuccess();
//         },
//         (err: string) => {
//           onError();
//         }
//       );
//     } catch (error) {
//       this.error = "An unexpected error occurred while updating the album";
//       console.error(
//         "An unexpected error occurred while updating the album:",
//         error
//       );
//     } finally {
//       this.loading = false;
//     }
//   };

//   deleteAlbum = async (
//     albumId: number,
//     orgId: string | undefined,
//     onSuccess: () => void,
//     onError: () => void
//   ) => {
//     this.loading = true;
//     this.error = null;

//     try {
//       await deleteAlbum(
//         albumId,
//         async () => {
//           await this.fetchAlbums(orgId);
//           onSuccess();
//         },
//         (err: string) => {
//           onError();
//         }
//       );
//     } catch (error) {
//       this.error = "An unexpected error occurred while deleting the album";
//       console.error(
//         "An unexpected error occurred while deleting the album:",
//         error
//       );
//     } finally {
//       this.loading = false;
//     }
//   };

//   fetchAlbumsbyId = async (albumId: number) => {
//     if (!albumId) return;
//     this.loading = true;
//     this.error = null;
//     try {
//       await getAlbumById(
//         albumId,
//         (res: { data: { folders: Album[] } }) => {
//           this.albumsbyID = res.data;
//         },
//         (err: string) => {
//           this.error = "Error fetching albums";
//           console.error("Error fetching albums:", err);
//         }
//       );
//     } catch (error) {
//       this.error = "An unexpected error occurred while fetching albums";
//       console.error(
//         "An unexpected error occurred while fetching albums:",
//         error
//       );
//     } finally {
//       this.loading = false;
//     }
//   };
}

export const albumsFolderStore = new AlbumsFolderStore();
export default AlbumsFolderStore;
