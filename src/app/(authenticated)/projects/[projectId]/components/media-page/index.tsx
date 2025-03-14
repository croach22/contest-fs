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
import ContentSelection from "./dialog";
import { Icon } from "@iconify/react";
import { Button } from "@/components/ui/button";
import {
  Asset,
  ASSET_PROCESSING_STATUSES,
  ASSET_UPLOAD_STATUS,
} from "@/types/asset";
import { ProgressBarClik } from "@/components/progress-bar-clik";
import VideoItemGrid from "./video-item-grid";
import { useUploadContext } from "@/context/upload.context";
import { defer } from "@/utils/async-utils";
import { FileDetails } from "@/types/fileUploder";

const ALBUM_REFRESH_INTERVAL = 30_000;
// const ASSET_REFRESH_INTERVAL = 30_000;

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
  const {
    uploads,
    visible,
    setVisible,
    hiddenUploadIds,
    setHiddenUploadIds,
    totalPercentage,
    totalTimeLeft,
  } = useUploadContext();

  const [loading, setLoading] = useState<boolean>(false);

  // instead of refreshing the panel we execute an effect.
  const [outdated, setOutdated] = useState<boolean>(false);

  const [isDragging, setIsDragging] = useState(false);
  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMountedRef = useRef(true);
  const fileUploaderRef = useRef<{
    uploadFile: (file: File) => Promise<void>;
  } | null>(null);
  const folderPhotosRef = useRef(folder?.photos);
  const projectAssetsRef = useRef(project?.project_assets);

  // ---------------------------------------------------------------------------------------------------------------  //

  const albumUploads: FileDetails[] = uploads.filter(
    (up) => up.albumDetails?.id === folder.id,
  );

  /**
   * Contains Current Folder Active Uploads.
   *
   * - that are NOT HIDDEN.
   * - belong to the folder.
   *
   * @remarks
   * The UploadContext `uploads` array could have uploads from other folders.
   */
  const folderUploads = albumUploads.filter(
    (upload) => !hiddenUploadIds.includes(upload.id),
  );

  const noneIndexingStatus = [
    ASSET_UPLOAD_STATUS.PENDING,
    ASSET_UPLOAD_STATUS.COMPLETED,
  ];
  const indexingUploads = folderUploads.filter(
    (fd) =>
      fd.status === FILE_UPLOAD_STATUS.COMPLETED &&
      !noneIndexingStatus.includes(fd.asset.upload_status as ASSET_UPLOAD_STATUS),
  );

  // ---------------------------------------------------------------------------------------------------------------  //

  /*------------------------------------------------------------------------------------------------------------------*/
  // Define refreshFolder with useCallback before using it in the useEffect
  const refreshFolder = useCallback(
    async (timeout = 10_000, reload = true) => {
      if (!folder) throw new Error("No Folder found");

      // get completed uploads and mark them as hidden
      const completedUploads = uploads.filter(
        (upload) => upload.status === FILE_UPLOAD_STATUS.COMPLETED,
      );
      const hiddenUploads = completedUploads.map((upload) => upload.id);
      setHiddenUploadIds(hiddenUploads);

      const updatedFolder = await defer(
        foldersService.getFolderById(folder.id),
        timeout,
      );

      if (!updatedFolder || !isMountedRef.current) {
        throw Error(`Can't fetch folder with id ${folder.id}`);
      }

      if (reload) {
        setFolder(updatedFolder);
      }

      return updatedFolder;
    },
    [folder, uploads, setHiddenUploadIds, setFolder, isMountedRef],
  );

  const refreshAlbum = useCallback(
    async (timeout: number = 10_000) => {
      console.info(`[ProjectMediaPage] refreshAlbum`, { timeout });

      if (!folder) return;
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
      }

      refreshTimeoutRef.current = setTimeout(() => {
        console.info(`[ProjectMediaPage] refreshAlbum >>> REFRESH`, {
          timeout,
        });

        // get completed uploads and mark them as hidden

        foldersService
          .getFolderById(folder.id)
          .then((updatedFolder) => {
            console.info(
              `Folder ${folder!.id!}: Folder Update. Success`,
              updatedFolder,
            );

            const completedUploads = uploads.filter(
              (upload) => upload.status === FILE_UPLOAD_STATUS.COMPLETED,
            );
            const hiddenUploads = completedUploads.map((upload) => upload.id);
            setHiddenUploadIds(hiddenUploads);

            if (updatedFolder) setFolder(updatedFolder);
          })
          .catch((error) => {
            console.error(`Folder ${folder!.id!}: Folder Update failed`, error);
          })
          .finally(() => {
            console.info(
              `Folder ${folder!.id!}: Folder Update.finally`,
              uploads,
            );
            if (refreshTimeoutRef.current)
              clearInterval(refreshTimeoutRef.current);
          });
      }, timeout);
    },
    [folder, setFolder, uploads, setHiddenUploadIds],
  );

  /*------------------------------------------------------------------------------------------------------------------*/

  // Update refs when props change
  useEffect(() => {
    folderPhotosRef.current = folder?.photos;
    projectAssetsRef.current = project?.project_assets;
  }, [folder?.photos, project?.project_assets]);

  useEffect(() => {
    const localFolderUploads = uploads.filter(
      (up) => up.albumDetails?.id === folder.id,
    );

    setVisible(localFolderUploads.length > 0);

    if (folderUploads.length > 0) {
      console.info(`[ProjectMedia] Refreshing`, folderUploads);

      refreshAlbum(ALBUM_REFRESH_INTERVAL).finally(() =>
        console.info(`[ProjectMedia] refreshAlbum: completed`),
      );
    }
  }, [folderUploads, uploads, folder, setVisible, refreshAlbum, visible]);

  /*------------------------------------------------------------------------------------------------------------------*/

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

    const curr = folderUploads.filter(
      (fid) => fid.asset.upload_status !== FILE_UPLOAD_STATUS.COMPLETED,
    );

    return folderStatuses + assetsStatuses + curr.length;
  }, [folder.photos, project.project_assets]);

  const isUploading = folderUploads.length > 0;

  const showProgressBar = useMemo(
    () => folderUploads.length > 0 || transcodingAssets > 0,
    [folderUploads.length, transcodingAssets],
  );

  // ---------------------------------------------------------------------------------------------------------------  //

  const handleNextStep = useCallback(() => {
    nextStep?.();
  }, [nextStep]);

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

  // ---------------------------------------------------------------------------------------------------------------  //

  // this is called whenever FileUploader change it's `uploadedAsset` property.
  const handleOnFileUpload = useCallback(
    async (asset?: Asset) => {
      if (!asset) {
        console.warn(`[ProjectMediaPage] onUpload: ASSET UNDEFINED`);
        return;
      }

      console.info(
        `[Project] onUpload: called from within FileUploader with asset id=${asset!.id}`,
      );
      if (!folder) return;

      if (!outdated) setOutdated(true);

      await refreshAlbum(ALBUM_REFRESH_INTERVAL);

      if (loading) setLoading(false);
    },
    [folder, loading, outdated, refreshAlbum],
  );

  /*  Video Item Grid variables and handlers -------------------------------- */

  const handleUpdateAsset = useCallback(
    (updatedAsset?: Asset) => {
      console.info(
        "[ProjectMedia] handleUpdateAsset: Update asset",
        updatedAsset,
      );

      // Implement the logic to update the asset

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

  /**
   * Asset Array for UI List.
   */
  const sortedAssets = useMemo(() => {
    const assets = [
      ...(folder?.photos || []),
      ...(project?.project_assets || []).map((asset) => asset.photos),
      ...folderUploads.map((v) => v.asset),
    ] as Asset[];

    return assets.sort((a, b) => a!.id - b!.id); // Example sorting by id
  }, [folderUploads, folder?.photos, project?.project_assets]);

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
    console.log("Selected items:", folderFileSelectionState.current);
  }, []);

  const handleDeletePhoto = useCallback((photoId: number) => {
    console.log("[Not Implemented] Delete photo with id:", photoId);
    // Implement the logic to delete the photo
  }, []);

  // ---------------------------------------------------------------------------------------------------------------  //

  const uploadStatusMessage = useMemo(() => {
    const completed = folderUploads.filter(
      (upload) => upload.status === FILE_UPLOAD_STATUS.COMPLETED,
    ).length;
    const allCompleted = completed === folderUploads.length;
    const noTranscodingLeft = transcodingAssets === 0;
    const someItemsPresent =
      folder?.photos?.length || project?.project_assets?.length;
    const isTranscoding = transcodingAssets > 0;
    const isEmpty = !folder?.photos?.length && !project?.project_assets?.length;

    if (allCompleted && noTranscodingLeft && someItemsPresent) {
      return "Indexing assets complete!";
    } else if (isEmpty) {
      return "Upload your media to get started";
    } else if (isTranscoding) {
      return "Processing your assets";
    } else {
      return "Editing your project assets";
    }
  }, [
    folderUploads,
    transcodingAssets,
    folder?.photos?.length,
    project?.project_assets?.length,
  ]);

  const error = "";
  const feedback = "Please do not close or refresh your window";

  return (
    <>
      <div className="grid grid-rows-2 h-full">
        <div className="flex flex-1 flex-col md:flex-row p-4 gap-8">
          <div
            role="region"
            aria-label="File upload area"
            className={`flex-1 flex flex-col items-center justify-center 
                      border-2 border-dashed ${isDragging ? "border-green-500" : "border-neutral-500"} 
                      rounded-md p-6 transition-colors duration-300
                      ${isUploading ? "opacity-50 cursor-not-allowed" : ""}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <div className="text-2xl mb-2">
              <Icon
                icon="bi:cloud-upload"
                className={`${isDragging ? "text-green-300" : "text-neutral-300"} size-16`}
                aria-hidden="true"
              />
            </div>
            <p className="text-lg mb-4">
              {isUploading ? "Uploading files..." : "Drag and drop files here"}
            </p>
            <p className="text-base text-neutral-400 mb-4">- OR -</p>
            <FileUploader
              folder={folder}
              onUpload={handleOnFileUpload}
              ref={fileUploaderRef}
            />
          </div>

          <div
            role="region"
            aria-label="Library search area"
            className="flex-1 flex flex-col items-center justify-center
                        bg-neutral-800 rounded-md p-6 gap-4 border border-neutral-300"
          >
            <div className="text-2xl mb-2">
              <Icon
                icon="bi:search"
                className="text-neutral-300 size-16"
                aria-hidden="true"
              />
            </div>
            <p className="text-lg mb-4">Search from Library</p>
            <ContentSelection project={project} setProject={setProject} />
          </div>
        </div>

        {/*nu video*/}
        <div className="flex flex-row">
          <div className="p-8 text-white flex flex-col gap-8">
            {error && (
              <div
                role="alert"
                className="bg-red-500 text-white p-4 rounded-md"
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
        </div>

        {/* PROGRESS BAR */}
        <div className="flex flex-col w-full">
          <div className="w-full">
            {showProgressBar ? (
              <>
                <ProgressBarClik
                  {...{
                    title: uploadStatusMessage + ` indexing:${indexingUploads.length}`,
                    feedback: feedback,
                    progress: showProgressBar ? totalPercentage : 100,
                    estimatedTime: `${totalTimeLeft} remaining`,
                  }}
                />
              </>
            ) : !project.project_assets?.length || !folder.photos?.length ? (
              <div className="flex flex-row justify-end place-content-end w-full">
                <div className="flex flex-col items-center  w-1/12">
                  <Button
                    className="border bg-[#38D535] border-none text-white font-bold"
                    onClick={handleNextStep}
                    type="button"
                  >
                    Continue
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col justify-end w-full">
                <div className="w-full"></div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
