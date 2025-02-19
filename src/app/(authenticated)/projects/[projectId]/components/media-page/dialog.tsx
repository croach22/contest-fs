'use client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Icon } from '@iconify/react/dist/iconify.js';
import { SmallSidebar } from './small-sidebar';
import { useEffect, useState } from 'react';
import foldersService from '@/services/folders.service';
import { getLastActiveOrganizationDetails } from '@/lib/utils';
import { useSession } from '@clerk/nextjs';
import { Album } from '@/types/album';
import Content from './content-dashboard';
import projectsService from '@/services/projects.service';
import { Project } from '@/types/project';

interface ContentSelectionDialogProps {
  project: Project;
  setProject: (project: Project) => void;
}

export default function ContentSelectionDialog({ project, setProject }: Readonly<ContentSelectionDialogProps>) {
  const { session } = useSession();
  const organizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );

  const [folders, setFolders] = useState<Album[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<Album>();
  const [selectedAssets, setSelectedAssets] = useState<number[]>(project.project_assets?.map((asset) => asset.photos?.id ?? 0) ?? []);

  useEffect(() => {
    foldersService.getAlbums(organizationDetails.id).then((data) => {
      setFolders(data);
      selectFolder(data[0]);
    });
  }, [organizationDetails.id]);


  const selectFolder = (folder: Album) => {
    foldersService.getFolderById(folder.id).then((data) => {
      if (!data) return;
      setSelectedFolder(data);
    });
  }

  const handleContinue = async () => {
    const currentAssets = project.project_assets;
    if (!currentAssets) return;
    const newAssets = selectedAssets.filter((asset) => !currentAssets.map((a) => a.id).includes(asset)).map((asset) => ({ id: -1, asset_id: asset }));
    const data = await projectsService.updateProject(project.id, { project_assets: [...currentAssets, ...newAssets] });
    if (data) {
      setSelectedAssets(project.project_assets?.map((asset) => asset.id) ?? []);
      setProject(data);
    };
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="text-white">
          <Icon icon="icon-park-outline:upload-two" />
          <span className="hidden md:block">
            Browse Files
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="flex flex-col max-h-[600px] h-full max-w-5xl text-white  space-y-0  gap-0 p-0">
        <DialogTitle hidden>
          Select Content
        </DialogTitle>
        <SmallSidebar folders={folders} selectedFolder={selectedFolder} setSelectedFolder={selectFolder}>
          <div className='flex flex-col h-full'>
            <Content
              folder={selectedFolder ?? folders[0]}
              setFolder={selectFolder}
              selectedAssets={selectedAssets}
              setSelectedAssets={setSelectedAssets}
            />
          </div>
        </SmallSidebar>
        <div className="p-4 bg-neutral-900 w-full h-16 flex justify-between items-center rounded-b-md">
          <div className="text-white text-sm font-medium underline">
            {selectedAssets.length} items selected
          </div>
          <DialogClose className='flex gap-3'>
            <Button
              className="border text-white rounded-full font-bold"
              variant='outline'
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
    </Dialog>
  );
}