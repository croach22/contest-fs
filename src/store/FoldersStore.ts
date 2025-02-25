/* eslint-disable @typescript-eslint/no-explicit-any */
import { makeAutoObservable, runInAction } from "mobx";
import { Album } from "@/types/album";

class FoldersStore {
  folders: Album[] = [];
  selectedFolder: Album | null = null;
  loading = false;
  error: string | null = null;

  constructor() {
    makeAutoObservable(this);
  }

  setFolders = (folders: Album[], skip?: boolean) => {
    this.folders = folders;
    if (this.selectedFolder && !skip) {
      const selectedFolder = this.folders.find(
        (folder) => folder.id === this.selectedFolder?.id,
      );
      if (selectedFolder !== this.selectedFolder) {
        this.setSelectedFolder(selectedFolder || null, true);
      }
    }
  };

  setSelectedFolder = (folder: Album | null, skip?: boolean) => {
    this.selectedFolder = folder;
    if (!skip) {
      this.updateFolder(folder as Album, true);
    }
  };

  updateFolder = (updatedFolder: Album | null, skip?: boolean) => {
    // if empty, remove the folder
    let newFolders = this.folders;
    if (!updatedFolder) {
      newFolders = this.folders.filter(
        (folder) => folder.id !== this.selectedFolder?.id,
      );
    } else {
      // if not empty, update the folder
      const index = this.folders.findIndex(
        (folder) => folder.id === updatedFolder.id,
      );
      if (index !== -1) {
        newFolders[index] = updatedFolder;
      } else {
        newFolders.push(updatedFolder);
      }
    }
    this.setFolders(newFolders, skip);
  };

  resetData() {
    runInAction(() => {
      this.folders = [];
    });
  }
}

export default FoldersStore;
