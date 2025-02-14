'use client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTrigger } from '@/components/ui/dialog';
import { Icon } from '@iconify/react/dist/iconify.js';
import { SmallSidebar } from './small-sidebar';
import { useEffect, useState } from 'react';
import foldersService from '@/services/folders.service';
import { getLastActiveOrganizationDetails } from '@/lib/utils';
import { useSession } from '@clerk/nextjs';
import { DashboardClient } from '@/app/(authenticated)/dashboard/[[...folderIds]]/components/client';
import { Album } from '@/types/album';


export default function ContentSelection() {
  const { session } = useSession();
  const organizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );
  const [folders, setFolders] = useState<Album[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<Album>();

  useEffect(() => {
    foldersService.getAlbums(organizationDetails.id).then((data) => {
      setFolders(data);
    });
  }, [organizationDetails.id]);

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
      <DialogContent className="flex flex-col max-h-[600px] h-full max-w-5xl text-white space-y-4 bg-black p-0">
        <SmallSidebar folders={folders} selectedFolder={selectedFolder} setSelectedFolder={setSelectedFolder}>
          <div className='flex flex-col'>
            <DashboardClient folder={selectedFolder ?? folders[0]} />  
            <DialogClose asChild>
              <Button
                className="border text-white rounded-md px-[16px] !py-[7px] flex gap-2 items-center"
                onClick={() => {}} // TODO: Add continue
                type="button"
              >
                <Icon icon="mynaui:file" className="text-lg" />
                Browse from files
              </Button>
            </DialogClose>
          </div>

        </SmallSidebar>
      </DialogContent>
    </Dialog>
  );
}