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
import { Asset } from "@/types/asset";
import { ProgressBarClik } from "@/components/progress-bar-clik";
import VideoItemGrid from "./video-item-grid";
import { useUploadContext } from "@/context/upload.context";
import { useAssetStatusPolling } from "@/hooks/use-asset-status-polling";
import { ProjectDebug } from "@/app/(authenticated)/projects/[projectId]/components/media-page/project-debug";
import { deferAsync } from "@/utils/async-utils";
import projectsService from "@/services/projects.service";

const ALBUM_REFRESH_INTERVAL = 5_000;
const POLLING_OPTIONS = {
  pollingInterval: 30_000,
} as const;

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

  // Update refs when props change
  useEffect(() => {
    folderPhotosRef.current = folder?.photos;
    projectAssetsRef.current = project?.project_assets;
  }, [folder?.photos, project?.project_assets]);

  useEffect(() => {
    
    console.info(`Project ${project!.id!}: UPLOADS CHANGE`, uploads);

    if(folderUploads.length > 0) {
      console.info(`Folder ${folder!.id!}: Folder Uploads: ${folderUploads.length}`, folderUploads);

      refreshAlbum(ALBUM_REFRESH_INTERVAL);
    }
    else {
      console.info(`[ProjectMedia] ALL COMPLETE: `, {folderUploads,hiddenUploadIds,uploads,photos:folder?.photos});
    }

    // if (project) {
    //   projectsService
    //     .getProjectById(Number(project.id))
    //     .then((uproject) => {
    //       console.info(
    //         `Project ${project!.id!}: Project Update success`,
    //         uproject,
    //       );
    //     })
    //     .catch((error) => {
    //       console.error(
    //         `Project ${project!.id!}: Project Update failed`,
    //         error,
    //       );
    //     })
    //     .finally(() => {
    //       console.info(`Project ${project!.id!}: ProUpdate.finally`, uploads);
    //     });
    // }

    // if(folder) {
    //   foldersService.getFolderById(Number(folder.id))
    //     .then((ufolder) => {
    //       console.info(`Folder ${folder!.id!}: Folder Update success`, ufolder);
    //     })
    //     .catch((error) => {
    //       console.error(`Folder ${folder!.id!}: Folder Update failed`, error);
    //     })
    //     .finally(() => {
    //       console.info(`Folder ${folder!.id!}: Folder Update.finally`, uploads);
    //     });
    // }
  }, [hiddenUploadIds,uploads,folder]);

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

      const updatedFolder = await foldersService.getFolderById(folder.id);

      if (!updatedFolder || !isMountedRef.current)
      {
        throw Error(`Can't fetch folder with id ${folder.id}`);
      }

      if (reload) {
        setFolder(updatedFolder);
      }

      return updatedFolder;
    },
    [folder, uploads, setHiddenUploadIds, setFolder, isMountedRef],
  );

  useEffect(() => {
    console.log(`[ProjectMedia] outdated:${outdated} loading:${loading}`);

    // Only proceed if we need to refresh and we're not already loading
    if (outdated && !loading) {

      // if(!loading) setLoading(true);

    //   refreshFolder(ALBUM_REFRESH_INTERVAL, false)
    //     .then((album) => {
    //       console.log(`[ProjectMedia] Updating album:${album.id} with photos:${album.photos?.length}`);
    //       setFolder(album);
    //     })
    //     .catch((reason) => {
    //       console.error(reason);
    //     })
    //     .finally(() => {
    //       if(outdated) setOutdated(false);
    //       if(loading) setLoading(false);
    //     });
    }
  }, [outdated, loading, refreshFolder, setFolder]);

  /**
   * 1. Gather completed uploads.
   * 2. Set hidden uploads to their ids.
   * 3. Fetch folder by id by invoking folder service.
   * 4.
   */
  const updateFolderAndUploads = useCallback(
    async (folderId: number, asset: Asset) => {
      console.info(
        `[ProjectMediaPage] updateFolderAndUploads > load photo ids.`,
        { asset, folderId, isMountedRef: isMountedRef.current },
      );

      if (!folderId || !isMountedRef.current) return;

      try {
        const completedUploads = uploads.filter(
          (upload) => upload.status === FILE_UPLOAD_STATUS.COMPLETED,
        );
        const hiddenUploads = completedUploads.map((upload) => upload.id);
        setHiddenUploadIds(hiddenUploads);

        // const updatedFolder = await foldersService.getFolderById(folderId);

        
        //   console.log(
        //     `[ProjectMediaPage] updateFolderAndUploads > SET FOLDER`,
        //     { updatedFolder })
        

        //   setFolder((prev) => {
        //     return {
        //       ...prev,
        //       photos: updatedFolder.photos,
        //     };
        //   });
          
        // }

      } catch (error) {
        console.error("Error updating folder and uploads:", error);
      }
    },
    [uploads, setHiddenUploadIds, setFolder],
  );

  /*------------------------------------------------------------------------------------------------------------------*/

  const refreshAlbum2 = useCallback(
    async (timeout = 10_000, asset?: Asset) => {
      console.info(`[ProjectMediaPage] REFRESH ALBUM`, { timeout, asset });

      // check if Project folder is mounted
      if (!folder || !isMountedRef.current) return;

      if (refreshTimeoutRef.current !== null) {
        console.debug(
          `[ProjectMediaPage] refreshAlbum > previous refresh in progress... (skipping)`,
        );
        return;
        // clearTimeout(refreshTimeoutRef.current);
      }

      const currentFolderId = folder.id;


      refreshTimeoutRef.current = setTimeout(
        async (asset?: Asset) => {
          try {
            console.debug(
              `[ProjectMediaPage] refreshAlbum > reset timeout and invoke updateFolderAndUploads`,
            );

            if (isMountedRef.current) {
              await updateFolderAndUploads(currentFolderId, asset!);
            }
          } catch (error) {
            console.error("Failed to refresh album:", error);
          }
        },
        timeout,
        asset,
      );
    },
    [folder, updateFolderAndUploads],
  );

  const refreshAlbum = async (timeout: number = 10_000) => {

    console.info(`[ProjectMediaPage] refreshAlbum`, { timeout });

    if (!folder) return;
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }

    refreshTimeoutRef.current = setTimeout(() => {

      console.info(`[ProjectMediaPage] refreshAlbum >>> REFRESH`, { timeout });

      // get completed uploads and mark them as hidden
      
      foldersService
        .getFolderById(folder.id)
        .then(updatedFolder =>{
          
          console.info(`Folder ${folder!.id!}: Folder Update. Success`, updatedFolder);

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
          console.info(`Folder ${folder!.id!}: Folder Update.finally`, uploads);
        });
      

      ;

    }, timeout);
  };

  const handleOnAssetCompleted = useCallback(
    (assetId: number, updatedAsset: Asset) => {
      console.info(
        `[ProjectMediaPage] onAssetCompleted > UPDATE ASSSET ID:${assetId}`,
        { updatedAsset },
      );

      setFolder((prev) => ({
        ...prev,
        photos: prev!.photos!.map((photo) =>
          photo.id === assetId ? updatedAsset : photo,
        ),
      }));

      // refreshAlbum(1000, updatedAsset); // Refresh quickly when asset completes
    },
    [refreshAlbum],
  );

  const { addAssetToPool, clearPool, completedCount, pooledCount } =
    useAssetStatusPolling({
      ...POLLING_OPTIONS,
      onAssetCompleted: handleOnAssetCompleted,
    });

  const prevPooledCountRef = useRef(pooledCount);

  const folderUploads = useMemo(() => {
    return uploads.filter(
      (upload) =>
        upload.albumDetails?.id === folder.id &&
        !hiddenUploadIds.includes(upload.id),
    );
  }, [uploads, folder.id, hiddenUploadIds]);

  const isUploading = useMemo(() => pooledCount > 0, [pooledCount]);
  const transcodingAssets = useMemo(() => pooledCount, [pooledCount]);
  const showProgressBar = useMemo(
    () => folderUploads.length > 0 || transcodingAssets > 0,
    [folderUploads.length, transcodingAssets],
  );

  // ---------------------------------------------------------------------------------------------------------------  //

  // Main mount effect
  useEffect(() => {
    console.debug(`[ProjectMediaPage] Mounted. > addExistingAssets`);

    /** Track {ProjectMediaPage} component mount state across re-renders */
    isMountedRef.current = true;

    // Defer adding assets to next tick to ensure stable mounting
    const timer = setTimeout(() => {
      if (isMountedRef.current) {
        addExistingAssets();
      }
    }, 100); // Increased timeout to ensure component is fully mounted

    return () => {
      console.debug(
        `[ProjectMediaPage] UnMount. > cleanup pool and refresh timeout`,
      );
      isMountedRef.current = false;
      clearTimeout(timer);
      if (refreshTimeoutRef.current) {
        clearTimeout(refreshTimeoutRef.current);
        refreshTimeoutRef.current = null;
      }

      // clear indexing processing asset pool.
      clearPool();
    };
  }, []); // Empty dependency array since we're using refs

  // Pooling effect
  useEffect(() => {
    let isActive = true;

    const handlePooling = async () => {
      // Guard against invalid states
      if (!folder || !project) {
        console.debug('[ProjectMediaPage] Pooling Effect: Missing folder or project', { 
          hasFolderId: !!folder?.id, 
          hasProjectId: !!project?.id 
        });
        return;
      }

      if (prevPooledCountRef.current === pooledCount) return;

      console.debug(`[ProjectMediaPage] Pooling Effect: executing effect logic`, {
        completedCount,
        pooledCount,
        prevCount: prevPooledCountRef.current,
      });

      const ms = 1000;
      const prevPooledCount = prevPooledCountRef.current;

      if (pooledCount === 0 && prevPooledCount === 0) return;

      if (pooledCount !== 0 && prevPooledCount > pooledCount) {
        console.debug(
          `[ProjectMediaPage] Pooling Effect: different counts prev:${prevPooledCount} < > current:${pooledCount}`,
        );
        if (isActive) {
          prevPooledCountRef.current = pooledCount;
        }
      } else if (pooledCount === 0 && prevPooledCount > 0) {
        console.debug(
          `[ProjectMediaPage] Pooling Effect: refreshing album in ms: ${ms}`,
        );

        try {
          const album = await refreshFolder(ms);
          if (isActive) {
            console.info(
              `[ProjectMediaPage] Pooling Effect: refreshed folder ${album.id}`,
            );
            prevPooledCountRef.current = pooledCount;
          }
        } catch (error) {
          console.error('[ProjectMediaPage] Pooling Effect: refresh failed', error);
        }
      }
    };

    handlePooling();

    return () => {
      isActive = false;
    };
  }, [pooledCount, refreshFolder, folder, project, completedCount]);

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

  const addExistingAssets = useCallback(() => {
    const folderPhotos = folderPhotosRef.current;
    const projectAssets = projectAssetsRef.current;

    console.info(`[ProjectMediaPage] addExistingAssets`, {
      folderPhotos,
      projectAssets,
    });

    if (!folderPhotos?.length && !projectAssets?.length) return;

    const processedAssets = new Set();
    const assetsToAdd: Asset[] = [];

    folderPhotos?.forEach((photo) => {
      if (
        photo.upload_status !== "COMPLETED" &&
        !processedAssets.has(photo.id)
      ) {
        processedAssets.add(photo.id);
        assetsToAdd.push(photo);
      }
    });

    projectAssets?.forEach((projectAsset) => {
      if (
        projectAsset.photos &&
        projectAsset.photos.upload_status !== "COMPLETED" &&
        !processedAssets.has(projectAsset.photos.id)
      ) {
        processedAssets.add(projectAsset.photos.id);
        assetsToAdd.push(projectAsset.photos);
      }
    });

    // Add assets in batches to prevent too many state updates
    if (assetsToAdd.length > 0) {
      // Use a small timeout to let the component mount fully
      setTimeout(() => {
        if (!isMountedRef.current) return;
        assetsToAdd.forEach((asset) => {
          addAssetToPool(asset);
        });
      }, 100); // Increased timeout to ensure component is fully mounted
    }
  }, [addAssetToPool]); // Removed folder and project dependencies

  // this is called whenever FileUploader change it's `uploadedAsset` property.
  const handleOnFileUpload = useCallback( async (asset?: Asset) => {
    if (!asset) {
      console.warn(`[ProjectMediaPage] onUpload: ASSET UNDEFINED`);
      return;
    }

    console.info(
      `[Project] onUpload: called from within FileUploader with asset id=${asset!.id}`,
    );
    if (!folder) return;

    if(!outdated) setOutdated(true);

    await refreshAlbum(ALBUM_REFRESH_INTERVAL);

    if(loading) setLoading(false);

  },[setOutdated]);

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

  const sortedAssets = useMemo(() => {
    const assets = [
      ...(folder?.photos || []),
      ...(project?.project_assets || []).map((asset) => asset.photos),
      ...folderUploads.map(v=>v.asset)      
    ] as Asset[];

    return assets.sort((a, b) => a!.id - b!.id); // Example sorting by id

  }, [uploads,folderUploads, folder.photos, project.project_assets]);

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

  if (loading) console.log("[Project loading]");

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
                    title: uploadStatusMessage,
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
