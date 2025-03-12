"use client";
import FileUploader from "@/components/file-uploader/fileUploader";
import VideoItemCheckbox from "@/components/video-item/video-item-checkbox";
import { useUploadContext } from "@/context/upload.context";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import foldersService from "@/services/folders.service";
import type { Album } from "@/types/album";
import type { Project } from "@/types/project";
import { Icon } from "@iconify/react/dist/iconify.js";
import { useMemo, useRef, useState, type DragEvent } from "react";
import ContentSelection from "./dialog";
import { Button } from "@/components/ui/button";

interface ProjectMediaPageProps {
  project: Project;
  setProject: (project: Project) => void;
  folder: Album;
  setFolder: (folder: Album) => void;
  nextStep?: () => void;
}

export default function ProjectMediaPage({
  project,
  setProject,
  folder,
  setFolder,
  nextStep,
}: Readonly<ProjectMediaPageProps>) {
  const { uploads, setVisible, hiddenUploadIds, setHiddenUploadIds } =
    useUploadContext();
  const [isDragging, setIsDragging] = useState(false);

  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  setVisible(false);
  const onFileUpload = async () => {
    refreshAlbum();
  };

  const folderUploads = useMemo(() => {
    return uploads.filter(
      (upload) =>
        upload.albumDetails?.id === folder.id &&
        !hiddenUploadIds.includes(upload.id),
    );
  }, [uploads, folder, hiddenUploadIds]);

  const refreshAlbum = async (timeout = 10_000) => {
    if (!folder) return;
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }

    refreshTimeoutRef.current = setTimeout(async () => {
      // get completed uploads and mark them as hidden
      const completedUploads = uploads.filter(
        (upload) => upload.status === FILE_UPLOAD_STATUS.COMPLETED,
      );
      const hiddenUploads = completedUploads.map((upload) => upload.id);
      setHiddenUploadIds(hiddenUploads);
      const updatedFolder = await foldersService.getFolderById(folder.id);
      if (updatedFolder) setFolder(updatedFolder);
    }, timeout);
  };

  const getUploadStatus = () => {
    const completed = folderUploads.filter(
      (upload) => upload.status === FILE_UPLOAD_STATUS.COMPLETED,
    ).length;

    if (
      completed === folderUploads.length &&
      transcodingAssets === 0 &&
      (folder.photos?.length || project.project_assets?.length)
    ) {
      return "Indexing assets complete!";
    } else if (!folder.photos?.length && !project.project_assets?.length) {
      return "Upload your media to get started";
    } else {
      return "Processing your assets";
    }
  };

  const transcodingAssets = useMemo(() => {
    const folderStatuses =
      folder.photos?.filter(
        (photo) => photo.upload_status !== FILE_UPLOAD_STATUS.COMPLETED,
      ).length ?? 0;
    const assetsStatuses =
      project.project_assets?.filter(
        (asset) =>
          asset.photos &&
          asset.photos.upload_status !== FILE_UPLOAD_STATUS.COMPLETED,
      ).length ?? 0;
    return folderStatuses + assetsStatuses;
  }, [folder.photos, project.project_assets]);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      for (const file of files) {
        await fileUploaderRef.current?.uploadFile(file);
      }
    }
  };

  const fileUploaderRef = useRef<{
    uploadFile: (file: File) => Promise<void>;
  } | null>(null);

  return (
    <div className="grid grid-rows-2 h-full">
      <div className="flex flex-1 flex-col md:flex-row p-4 gap-8">
        {/* Left Card: Drag & Drop */}
        <div
          className={`flex-1 flex flex-col items-center justify-center 
                      border-2 border-dashed ${isDragging ? "border-green-500" : "border-neutral-500"} 
                      rounded-md p-6 transition-colors duration-300`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="text-2xl mb-2">
            <Icon
              icon="bi:cloud-upload"
              className={`${isDragging ? "text-green-300" : "text-neutral-300"} size-16`}
            />
          </div>
          <p className="text-lg mb-4">Drag and drop files here</p>
          <p className="text-base text-neutral-400 mb-4">- OR -</p>
          <FileUploader
            folder={folder}
            onUpload={onFileUpload}
            ref={fileUploaderRef}
          />
        </div>

        {/* Right Card: Search from Library */}
        <div
          className="flex-1 flex flex-col items-center justify-center 
                        bg-neutral-800 rounded-md p-6 gap-4 border border-neutral-300"
        >
          <div className="text-2xl mb-2">
            <Icon icon="bi:search" className="text-neutral-300 size-16" />
          </div>
          <p className="text-lg mb-4">Search from Library</p>
          <ContentSelection project={project} setProject={setProject} />
        </div>
      </div>
      <div className="p-8 text-white flex flex-col gap-8">
        <div className="flex gap-4 flex-wrap">
          {folder.photos?.map((photo) => (
            <VideoItemCheckbox
              asset={photo}
              size="medium"
              key={photo.id}
              status={
                photo.upload_status === FILE_UPLOAD_STATUS.COMPLETED
                  ? "checked"
                  : "indeterminate"
              }
            />
          ))}
          {project.project_assets?.map(
            (asset) =>
              asset.photos && (
                <VideoItemCheckbox
                  asset={asset.photos}
                  size="medium"
                  key={asset.id}
                  status={
                    asset.photos.upload_status === FILE_UPLOAD_STATUS.COMPLETED
                      ? "checked"
                      : "indeterminate"
                  }
                />
              ),
          )}
        </div>

        <div className="flex justify-between">
          <div className="flex gap-2 w-1/3 items-baseline">
            <p className="font-bold">{getUploadStatus()}</p>
            {folderUploads.length > 0 && (
              <span className="text-neutral-600 text-sm">
                Please do not close or refresh your window
              </span>
            )}
          </div>
          {/* Upload status */}
          {folderUploads.length > 0 || transcodingAssets > 0 ? (
            <div className="flex items-center gap-2 w-full">
              <div className="w-full bg-neutral-700 rounded-full h-2.5">
                <div
                  className="bg-green-600 h-2.5 rounded-full"
                  style={{
                    width: `${((transcodingAssets + folderUploads.length) / (folderUploads.length + (folder.photos?.length ?? 0) || 0)) * 100}%`,
                  }}
                ></div>
              </div>
            </div>
          ) : project.project_assets?.length || folder.photos?.length ? (
            <Button
              className="border bg-[#38D535] border-none text-white font-bold"
              onClick={() => nextStep && nextStep()}
              type="button"
            >
              Continue
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
