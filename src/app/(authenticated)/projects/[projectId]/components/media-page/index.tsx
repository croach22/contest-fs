"use client";
import React, {
  Dispatch,
  type DragEvent,
  SetStateAction,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import FileUploader from "@/components/file-uploader/fileUploader";
import foldersService from "@/services/folders.service";
import type { Album } from "@/types/album";
import type { Project } from "@/types/project";
import ProcessingProgressBar from "@/components/processing-progress-bar/ProcessingProgressBar";
import ContentSelection from "./dialog";
import { Icon } from "@iconify/react";
import { Button } from "@/components/ui/button";
import { Asset } from "@/types/asset";
import VideoItemGrid from "./video-item-grid";
import { useUploadContext } from "@/context/upload.context";
import { FileDetails } from "@/types/fileUploder";
import projectsService from "@/services/projects.service";
import { getAverageProcessingProgress } from "@/utils/assetProcessing";

const ALBUM_REFRESH_INTERVAL = 30_000;

interface ProjectMediaPageProps {
  project: Project;
  setProject: Dispatch<SetStateAction<Project>>;
  folder: Album;
  setFolder: Dispatch<SetStateAction<Album>>;
  nextStep?: () => void;
}

export default function ProjectMediaPage({
  project,
  setProject,
  folder,
  setFolder,
  nextStep,
}: Readonly<ProjectMediaPageProps>) {
  const { uploads, visible, setVisible, hiddenUploadIds, setHiddenUploadIds } =
    useUploadContext();

  const [isDragging, setIsDragging] = useState(false);

  const [error, setError] = useState<string>("");

  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // ---------------------------------------------------------------------------------------------------------------  //

  const albumUploads: FileDetails[] = useMemo(() => {
    return uploads.filter((up) => up.albumDetails?.id === folder.id);
  }, [folder.id, uploads]);

  const folderUploads = useMemo(() => {
    return albumUploads.filter(
      (upload) => !hiddenUploadIds.includes(upload.id),
    );
  }, [hiddenUploadIds, albumUploads]);

  // ---------------------------------------------------------------------------------------------------------------  //

  const refreshAlbum = useCallback(
    async (timeout: number = ALBUM_REFRESH_INTERVAL) => {
      // keep the latest timeout definition.

      if (refreshTimeoutRef.current) clearTimeout(refreshTimeoutRef.current);
      if (!folder) return;

      refreshTimeoutRef.current = setTimeout(() => {
        foldersService
          .getFolderById(folder.id)
          .then(async (updatedFolder) => {
            // update hiddenUploadsIds with the folder update information.
            const completedUploads = uploads.filter(
              (upload) => upload.status === FILE_UPLOAD_STATUS.COMPLETED,
            );
            const hiddenUploads = completedUploads.map((upload) => upload.id);
            setHiddenUploadIds(hiddenUploads);

            if (updatedFolder) {
              setFolder(updatedFolder);
              const completedPhotos =
                updatedFolder.photos?.filter(
                  (photo) =>
                    photo.upload_status === FILE_UPLOAD_STATUS.COMPLETED,
                ) || [];
              const newPhotos = completedPhotos.filter(
                (photo) =>
                  !project.project_assets?.some(
                    (asset) => asset.asset_id === photo.id,
                  ),
              );
              if (newPhotos.length > 0) {
                const newAssets = newPhotos.map((photo) => ({
                  asset_id: photo.id,
                  id: -1,
                }));
                projectsService
                  .updateProject(project.id, {
                    project_assets: newAssets,
                  })
                  .then((updatedProject) => {
                    if (updatedProject) {
                      setProject(updatedProject);
                    }
                  })
                  .catch((err: Error) => {
                    console.warn("Failed to update project with assets:", err);
                  });
              }
            }
          })
          .catch((error) => {
            console.warn(error);
            setError(`Fail to refresh album id=${folder!.id!}: ${error}`);
          })
          .finally(() => {
            if (refreshTimeoutRef.current)
              clearInterval(refreshTimeoutRef.current);
          });
      }, timeout);
    },
    [
      folder,
      uploads,
      setHiddenUploadIds,
      setFolder,
      project.project_assets,
      project.id,
      setProject,
    ],
  );

  /*------------------------------------------------------------------------------------------------------------------*/

  useEffect(() => {
    if (folderUploads.length > 0) {
      refreshAlbum(ALBUM_REFRESH_INTERVAL);
    }
  }, [folderUploads, uploads, folder, setVisible, refreshAlbum, visible]);

  /*------------------------------------------------------------------------------------------------------------------*/

  const numAssetsInProgress = useMemo(() => {
    const assetsStatuses =
      project.project_assets?.filter(
        (asset) =>
          asset.photos &&
          asset.photos.upload_status !== FILE_UPLOAD_STATUS.COMPLETED,
      ).length ?? 0;

    const curr = folderUploads.filter(
      (fid) => fid.asset.upload_status !== FILE_UPLOAD_STATUS.COMPLETED,
    );

    // folder.photos statuses
    const folderStatuses =
      folder.photos?.filter(
        (photo) => photo.upload_status !== FILE_UPLOAD_STATUS.COMPLETED,
      ).length ?? 0;

    return assetsStatuses + curr.length + folderStatuses;
  }, [folderUploads, project.project_assets, folder.photos]);

  const isUploading = folderUploads.length > 0;

  const isUploadInProgress = useMemo(
    () => numAssetsInProgress > 0,
    [numAssetsInProgress],
  );

  const [showProcessingBar, setShowProcessingBar] = useState(false);

  const processingAssets = useMemo(() => {
    return folderUploads
      .map((upload) => upload.asset)
      .filter((asset) =>
        [
          "PENDING",
          "FILE_SAVED",
          "META_DATA_SAVED",
          "TRANSCODINGS_SAVED",
        ].includes(asset.upload_status),
      );
  }, [folderUploads]);

  const processingProgress = useMemo(() => {
    return getAverageProcessingProgress(processingAssets);
  }, [processingAssets]);

  useEffect(() => {
    if (!isUploadInProgress) {
      const timeout = setTimeout(() => {
        setShowProcessingBar(true);
      }, 5000);
      return () => clearTimeout(timeout);
    } else {
      setShowProcessingBar(false);
    }
  }, [isUploadInProgress]);

  // ---------------------------------------------------------------------------------------------------------------  //

  const handleDragOver = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(async (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      for (const file of files) {
        await fileUploaderRef.current?.uploadFile(file);
      }
    }
  }, []);

  const fileUploaderRef = useRef<{
    uploadFile: (file: File) => Promise<void>;
  } | null>(null);

  // ---------------------------------------------------------------------------------------------------------------  //

  const handleOnFileUploadFinished = useCallback(
    async (asset?: Asset) => {
      if (!asset) return;
      if (!folder) return;
      await refreshAlbum(ALBUM_REFRESH_INTERVAL);
    },
    [folder, refreshAlbum],
  );

  const handleNextStep = useCallback(() => {
    nextStep?.();
  }, [nextStep]);

  // ---------------------------------------------------------------------------------------------------------------  //
  /*  Video Item Grid variables and handlers -------------------------------- */

  const handleUpdateAsset = useCallback(
    (updatedAsset?: Asset) => {
      if (!folder?.photos) return;
      const updatedPhotos = folder.photos.map((p) =>
        p.id === updatedAsset?.id ? updatedAsset : p,
      );
      setFolder({
        ...folder,
        photos: updatedPhotos,
      });
    },
    [folder, setFolder],
  );

  const sortedAssets = useMemo(() => {
    const assets = [
      ...(project?.project_assets || []).map(
        (projectAsset) => projectAsset.photos,
      ),
      ...folderUploads.map((v) => v.asset),
      ...(folder.photos?.filter(
        (p) => p.upload_status != FILE_UPLOAD_STATUS.COMPLETED,
      ) || []),
    ] as Asset[];

    // remove duplicates
    const uniqueAssets = Array.from(
      new Set(assets.map((asset) => asset.id)),
    ).map((id) => assets.find((asset) => asset.id === id));

    // filter out undefined values
    const filteredAssets = uniqueAssets.filter((asset) => asset !== undefined);
    // Sort the assets based on ID

    return filteredAssets.sort((a, b) => a.id - b.id);
  }, [folderUploads, project?.project_assets, folder.photos]);

  // ---------------------------------------------------------------------------------------------------------------  //

  const folderFileSelectionState: React.MutableRefObject<{
    selectedFileIds: number[];
    selectedFolderIds: number[];
  }> = useRef({
    selectedFileIds: [],
    selectedFolderIds: [],
  });

  const handleSelectItem = useCallback((assetId: number) => {
    if (folderFileSelectionState.current.selectedFileIds.includes(assetId)) {
      folderFileSelectionState.current.selectedFileIds =
        folderFileSelectionState.current.selectedFileIds.filter(
          (id) => id !== assetId,
        );
    } else {
      folderFileSelectionState.current.selectedFileIds.push(assetId);
    }
  }, []);

  const handleDeletePhoto = useCallback((photoId: number) => {
    console.log("[Not Implemented] Delete photo with id:", photoId);
  }, []);

  // ---------------------------------------------------------------------------------------------------------------  //

  const isEmpty = useMemo(() => {
    return (
      !folder.photos?.length &&
      (project?.project_assets == null || project.project_assets.length === 0)
    );
  }, [project?.project_assets, folder.photos]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex flex-col md:flex-row p-4 gap-4 md:gap-8">
        {/* Left Card: Drag & Drop */}
        <div
          role="region"
          aria-label="File upload area"
          className={`w-full md:flex-1 flex flex-col items-center justify-center 
                      border-2 border-dashed ${isDragging ? "border-green-500" : "border-neutral-500"} 
                      rounded-md p-4 md:p-6 transition-colors duration-300 mb-4 md:mb-0
                      ${isUploading ? "opacity-50 cursor-not-allowed" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="text-2xl mb-2">
            <Icon
              icon="bi:cloud-upload"
              className={`${isDragging ? "text-green-300" : "text-neutral-300"} size-12 md:size-16`}
              aria-hidden="true"
            />
          </div>
          <p className="text-lg mb-4">
            {isUploading ? "Uploading files..." : "Drag and drop files here"}
          </p>
          <p className="text-base text-neutral-400 mb-4">- OR -</p>
          <FileUploader
            folder={folder}
            onUpload={handleOnFileUploadFinished}
            ref={fileUploaderRef}
          />
        </div>

        <div
          role="region"
          aria-label="Library search area"
          className="w-full md:flex-1 flex flex-col items-center justify-center
                        bg-neutral-800 rounded-md p-4 md:p-6 gap-4 border border-neutral-300"
        >
          <div className="text-2xl mb-2">
            <Icon
              icon="bi:search"
              className="text-neutral-300 size-12 md:size-16"
              aria-hidden="true"
            />
          </div>
          <p className="text-lg mb-4">Search from Library</p>
          <ContentSelection project={project} setProject={setProject} />
        </div>
      </div>

      {/* Video Grid Section */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 text-white">
        {error && (
          <div
            role="alert"
            className="bg-red-500 text-white p-4 rounded-md mb-4"
          >
            {error}
          </div>
        )}
        <VideoItemGrid
          sortedAssets={sortedAssets}
          handleUpdateAsset={handleUpdateAsset}
          handleDeletePhoto={handleDeletePhoto}
          folderFileSelectionState={folderFileSelectionState.current}
          handleSelectItem={handleSelectItem}
        />
      </div>

      {/* PROGRESS BAR */}
      <div className="p-4 mt-auto">
        <div className="w-full">
          {isUploadInProgress ? (
            <>
              <div className="text-center text-white text-lg text-bold">
                Upload in progress...
              </div>
            </>
          ) : isEmpty ? (
            <div className="text-center">
              Upload or select media to get started
            </div>
          ) : (
            <div className="flex justify-center w-full">
              <div className="w-full md:w-auto">
                <Button
                  className="border bg-[#38D535] border-none text-white font-bold w-full md:w-auto"
                  onClick={handleNextStep}
                  type="button"
                >
                  Continue
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* PROCESSING BAR */}
      {showProcessingBar && (
        <ProcessingProgressBar progress={processingProgress} />
      )}
    </div>
  );
}
