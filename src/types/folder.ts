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
