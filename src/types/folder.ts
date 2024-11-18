export interface Folder {
  id: number;
  name: string;
  other_albums?: Folder[];
}

export interface FolderAccordionProps {
  folder: Folder;
  nested?: boolean;
}
