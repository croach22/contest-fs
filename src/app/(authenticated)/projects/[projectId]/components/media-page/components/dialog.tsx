"use client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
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
      <DialogContent className="fixed inset-0 z-[60] m-auto flex h-[min(85dvh,760px)] w-[min(96vw,1100px)] max-w-none min-h-[520px] translate-x-0 translate-y-0 flex-col overflow-hidden border-neutral-800 bg-neutral-900 text-white space-y-0 gap-0 p-0 data-[state=closed]:slide-out-to-left-0 data-[state=closed]:slide-out-to-top-0 data-[state=open]:slide-in-from-left-0 data-[state=open]:slide-in-from-top-0">
        <DialogTitle hidden>Select Content</DialogTitle>
        <SmallSidebar
          folders={folders}
          selectedFolder={selectedFolder}
          setSelectedFolder={selectFolder}
        >
          <div className="flex min-h-0 flex-col h-full">
            <Content
              folder={selectedFolder ?? folders[0]}
              setFolder={selectFolder}
              selectedAssets={selectedAssets}
              setSelectedAssets={setSelectedAssets}
            />
          </div>
        </SmallSidebar>
        <div className="shrink-0 p-4 bg-neutral-900 w-full h-16 flex justify-between items-center border-t border-neutral-800">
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
              View Info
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
