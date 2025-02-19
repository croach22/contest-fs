import { Album } from "./album";

export interface Folder {
  id: number;
  name: string;
  other_albums?: Folder[];
}

export interface FolderAccordionProps {
  folder: Folder;
  nested?: boolean;
}

export interface FolderMoveIdProps {
  videos: number[];
  folders: number[];
}

// folderItem Types
export type SelectedFileFolderIds = number[];

type AlbumType = {
  id: number;
  name: string;
  event_id: number | null;
  created_time: string;
  user_id: number;
  organization_id: string;
  parent_album_id?: number;
  root?: boolean;
};

export type FolderType = {
  id: number;
  name: string;
  event_id: number | null;
  created_time: string;
  user_id: number;
  organization_id: string;
  other_albums: AlbumType[];
};

export type HandleSelectFolder = (
  event: React.MouseEvent<HTMLButtonElement>,
  folderId: number,
  index: number,
  type: "folder" | "video",
) => void;

export type FolderItemProps = {
  folder: Album;
  setFolder: (folder: Album) => void;
  handleDeleteFolder: (folderId: number) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handleSelectFolder: any;
  handleOnDrop: (selected: { videos: number[]; folders: number[] }) => void;
  selectedFolderIds: SelectedFileFolderIds;
  selectedFileIds: SelectedFileFolderIds;
  parentFolderId: number | null;
};
