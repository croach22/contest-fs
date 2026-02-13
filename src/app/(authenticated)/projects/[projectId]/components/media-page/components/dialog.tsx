"use client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Icon } from "@iconify/react";
import { SmallSidebar } from "./small-sidebar";
import {
  Dispatch,
  SetStateAction,
  useCallback,
  useEffect,
  useState,
} from "react";
import foldersService from "@/services/folders.service";
import { Album } from "@/types/album";
import Content from "./content-dashboard";
import projectsService from "@/services/projects.service";
import { Project } from "@/types/project";
import { useAuthContext } from "@/context/auth.context";
import AssetDetailsModal from "@/components/asset-details/asset-details-modal";

interface ContentSelectionDialogProps {
  project: Project;
  setProject: Dispatch<SetStateAction<Project>>;
}

export default function ContentSelectionDialog({
  project,
  setProject,
}: Readonly<ContentSelectionDialogProps>) {
  const { organizationDetails } = useAuthContext();
  const [folders, setFolders] = useState<Album[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<Album>();
  const [selectedAssets, setSelectedAssets] = useState<number[]>(
    project.project_assets?.map((asset) => asset.asset_id) ?? [],
  );
  const [isAssetInfoOpen, setIsAssetInfoOpen] = useState(false);
  const selectedAssetIdForInfo =
    selectedAssets.length === 1 ? selectedAssets[0] : null;

  const sortAlbumsByNewest = useCallback((albums: Album[]): Album[] => {
    return [...albums]
      .map((album) => ({
        ...album,
        other_albums: album.other_albums
          ? sortAlbumsByNewest(album.other_albums)
          : [],
      }))
      .sort(
        (a, b) =>
          Date.parse(b.created_time ?? "") - Date.parse(a.created_time ?? ""),
      );
  }, []);

  const selectFolder = useCallback(
    (folder: Album) => {
      if (folder?.id) {
        foldersService.getFolderById(folder.id).then((data) => {
          if (!data) return;
          const [sortedFolder] = sortAlbumsByNewest([data]);
          setSelectedFolder(sortedFolder ?? data);
        });
      }
    },
    [sortAlbumsByNewest],
  );

  useEffect(() => {
    if (organizationDetails?.id)
      foldersService.getAlbums(organizationDetails.id).then((data) => {
        const sortedAlbums = sortAlbumsByNewest(data);
        setFolders(sortedAlbums);
        if (sortedAlbums[0]) {
          selectFolder(sortedAlbums[0]);
        }
      });
  }, [organizationDetails, selectFolder, sortAlbumsByNewest]);

  const handleContinue = async () => {
    const currentAssets = project.project_assets;
    if (!currentAssets) return;
    const newAssets = selectedAssets.map((assetId) => {
      const asset = currentAssets.find((a) => a.asset_id === assetId);
      return asset
        ? { asset_id: asset.asset_id, id: asset.id }
        : { asset_id: assetId, id: -1 };
    });
    const data = await projectsService.updateProject(project.id, {
      project_assets: newAssets,
    });
    if (data) {
      setSelectedAssets(
        project.project_assets?.map((asset) => asset.asset_id) ?? [],
      );
      setProject(data);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="text-white">
          Open Library
        </Button>
      </DialogTrigger>
      <DialogContent className="relative flex flex-col max-h-[600px] h-full max-w-5xl text-white  space-y-0  gap-0 p-0">
        <DialogClose asChild>
          <button
            type="button"
            className="absolute right-3 top-3 z-20 rounded-full bg-black/40 p-1 text-neutral-200 hover:bg-black/70 hover:text-white"
            aria-label="Close asset library"
          >
            <Icon icon="mdi:close" className="size-4" />
          </button>
        </DialogClose>
        <DialogTitle hidden>Select Content</DialogTitle>
        <SmallSidebar
          folders={folders}
          selectedFolder={selectedFolder}
          setSelectedFolder={selectFolder}
        >
          <div className="flex flex-col h-full">
            <Content
              folder={selectedFolder ?? folders[0]}
              setFolder={selectFolder}
              selectedAssets={selectedAssets}
              setSelectedAssets={setSelectedAssets}
            />
          </div>
        </SmallSidebar>
        <div className="p-4 bg-neutral-800 w-full h-16 flex justify-between items-center rounded-b-md">
          <div className="flex items-center gap-3">
            <div className="text-white text-sm font-medium underline">
              {selectedAssets.length} items selected
            </div>
            <Button
              className="border text-white rounded-full font-bold"
              variant="outline"
              type="button"
              disabled={selectedAssetIdForInfo == null}
              onClick={() => setIsAssetInfoOpen(true)}
            >
              View Info / View More
            </Button>
          </div>
          <DialogClose className="flex gap-3">
            <Button
              className="border text-white rounded-full font-bold"
              variant="outline"
              onClick={() => setSelectedAssets([])}
              type="button"
            >
              Cancel
            </Button>
            <Button
              className="border bg-green-500 border-none text-black rounded-full font-bold"
              onClick={handleContinue}
              type="button"
            >
              Add Content
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
      <AssetDetailsModal
        assetId={selectedAssetIdForInfo}
        open={isAssetInfoOpen}
        onOpenChange={setIsAssetInfoOpen}
      />
    </Dialog>
  );
}
