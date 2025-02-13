'use client';
import FileUploader from '@/components/file-uploader/fileUploader';
import { Button } from '@/components/ui/button';
import VideoItemCheckbox from '@/components/video-item/video-item-checkbox';
import { useUploadContext } from '@/context/upload.context';
import { FILE_UPLOAD_STATUS } from '@/interfaces/common-enums';
import foldersService from '@/services/folders.service';
import { Album } from '@/types/album';
import { Project } from '@/types/project';
import { Icon } from '@iconify/react/dist/iconify.js';
import { useMemo, useRef, useState } from "react";

interface ProjectMediaPageProps {
  project: Project;
  folder: Album;
}
export default function ProjectMediaPage({ project, folder: initialFolder }: Readonly<ProjectMediaPageProps>) {
  const { uploads, setVisible, hiddenUploadIds, setHiddenUploadIds } = useUploadContext();
  const [folder, setFolder] = useState<Album>(initialFolder);
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  setVisible(false);
  const onFileUpload = async () => {
    refreshAlbum();
  };

  const folderUploads = useMemo(() => {
    return uploads.filter((upload) => upload.albumDetails?.id === folder.id && !hiddenUploadIds.includes(upload.id));
  }, [uploads, folder, hiddenUploadIds]);

  const refreshAlbum = async (timeout: number = 10_000) => {
    if (!folder) return;
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }

    refreshTimeoutRef.current = setTimeout(async () => {
      // get completed uploads and mark them as hidden
      const completedUploads = uploads.filter((upload) => upload.status === FILE_UPLOAD_STATUS.COMPLETED);
      const hiddenUploads = completedUploads.map((upload) => upload.id);
      setHiddenUploadIds(hiddenUploads);
      const updatedFolder = await foldersService.getFolderById(folder.id);
      if (updatedFolder) setFolder(updatedFolder);
    }, timeout);
  }

  const getUploadStatus = () => {

    if (folderUploads.length === 0 && folder.photos?.length !== 0) {
      return 'No uploads in progress';
    }

    const completed = folderUploads.filter((upload) => upload.status === 'COMPLETED').length;

    if (completed === folderUploads.length) {
      return 'All uploads completed';
    }
  }
    
  return (
    <div className='grid grid-rows-2 bg-neutral-900 h-full'>
      <div className="flex flex-col h-full text-white">
        {/* Top Nav / Header */}
        <div className="flex items-center justify-between border-b border-neutral-700 p-6">
          {/* Left side: Breadcrumb + Project Name */}
          <div className="flex items-center gap-8">
            <div className='flex items-center gap-2'>
            <button className="text-neutral-400 hover:text-neutral-200">
              My Projects
            </button>
            <Icon icon="bi:chevron-left" className="text-neutral-400" />
            <span className="font-semibold">
              {project.name}
            </span>
            </div>
            <div className="text-xs items-center text-neutral-500 flex gap-2">
            <Icon icon="bi:cloud" className="text-neutral-400 size-4" />
              Auto saved on DD/MM/YYYY; HH:MM:SS
            </div>
          </div>

          {/* Right side: Page Title or Action */}
          <div className="text-2xl font-bold">
            Add Your Media
          </div>
        </div>

        {/* Main Content */}
        <div className="flex flex-1 flex-col md:flex-row p-4 gap-8">
          {/* Left Card: Drag & Drop */}
          <div className="flex-1 flex flex-col items-center justify-center 
                          border-2 border-dashed border-neutral-500 
                          rounded-md p-6">
            <div className="text-2xl mb-2">
              <Icon icon="bi:cloud-upload" className='text-neutral-300 size-16' />
            </div>
            <p className="text-lg mb-4">Drag and drop files here</p>
            <p className="text-base text-neutral-400 mb-4">- OR -</p>
            <FileUploader folder={folder} onUpload={onFileUpload} />
          </div>

          {/* Right Card: Search from Library */}
          <div className="flex-1 flex flex-col items-center justify-center 
                          bg-neutral-800 rounded-md p-6 gap-4 border border-neutral-300">
            <div className="text-2xl mb-2">
              <Icon icon="bi:search" className='text-neutral-300 size-16' />
            </div>
            <p className="text-lg mb-4">Search from Library</p>
            <Button className="px-4 py-2 bg-neutral-200 text-black rounded">
              Browse Folders
            </Button>
          </div>
        </div>
      </div>
      <div className="p-8 text-white flex flex-col gap-8">
        <div className='flex gap-4 flex-wrap'>
        { folder.photos?.map((photo) => (
          <VideoItemCheckbox asset={photo} size="medium" key={photo.id} status={photo.upload_status === FILE_UPLOAD_STATUS.COMPLETED ? 'checked' : 'indeterminate'} />
        ))}
        </div>

        <div className='flex justify-between'>
          <p>
            {getUploadStatus()}
          </p>
          {/* Upload status */}
          {folderUploads.length > 0 ? (
            <div className=''>
            </div>
          ) : null}

        </div>
      </div>
    </div>
  );
}
