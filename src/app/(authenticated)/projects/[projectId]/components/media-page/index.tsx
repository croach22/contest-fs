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
import ContentSelection from "./components/dialog";
import { Icon } from "@iconify/react";
import { Asset } from "@/types/asset";
import VideoItemGrid from "./components/video-item-grid";
import { useUploadContext } from "@/context/upload.context";
import { FileData, FileDetails } from "@/types/fileUploader";
import projectsService from "@/services/projects.service";
import ProcessingStatus from "./components/processing-status";
import briefService from "@/services/brief.service";
import { Brief } from "@/types/brief";
import { BriefFormModal } from "./components/brief-form-modal";
import { FileText } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Label } from "@/components/ui/label";
import { useAuth } from "@clerk/nextjs";
import apiService from "@/services/api.service";

const ALBUM_REFRESH_INTERVAL = 30_000;

interface ProjectMediaPageProps {
  project: Project;
  setProject: Dispatch<SetStateAction<Project>>;
  folder: Album;
  setFolder: Dispatch<SetStateAction<Album>>;
  nextStep?: () => void;
  visible: boolean;
}

export default function ProjectMediaPage({
  project,
  setProject,
  folder,
  setFolder,
  nextStep,
  visible,
}: Readonly<ProjectMediaPageProps>) {
  const { uploads, hiddenUploadIds, setHiddenUploadIds } = useUploadContext();
  const { getToken } = useAuth();

  const [isDragging, setIsDragging] = useState(false);
  const isMobile = useMemo(() => {
    return globalThis.innerWidth < 768;
  }, []);
  const [error, setError] = useState<string>("");
  const [showBriefForm, setShowBriefForm] = useState(false);
  const [brief, setBrief] = useState<Brief | null>(null);
  const [briefLoaded, setBriefLoaded] = useState(false);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const hasTriggeredBriefForm = useRef(false);

  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const poolingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // ---------------------------------------------------------------------------------------------------------------  //

  const folderUploads: FileDetails[] = useMemo(() => {
    return uploads
      .filter((up) => up.albumDetails?.id === folder.id)
      .filter((upload) => !hiddenUploadIds.includes(upload.id))
      .filter(
        (upload) =>
          ![FILE_UPLOAD_STATUS.CANCELLED, FILE_UPLOAD_STATUS.SKIPPED].includes(
            upload.status,
          ),
      );
  }, [folder.id, uploads, hiddenUploadIds]);

  const existingFileNames = useMemo(() => {
    const names = new Set<string>();
    project.project_assets?.forEach((projectAsset) => {
      if (projectAsset.photos?.filename) {
        names.add(projectAsset.photos.filename);
      }
    });
    folder.photos?.forEach((photo) => {
      if (photo.filename) {
        names.add(photo.filename);
      }
    });
    return Array.from(names);
  }, [project.project_assets, folder.photos]);

  const checkExistingFolder = useCallback(
    (folder: Album) => {
      const completedPhotos =
        folder.photos?.filter(
          (photo) => photo.upload_status === FILE_UPLOAD_STATUS.COMPLETED,
        ) || [];
      const newPhotos = completedPhotos.filter(
        (photo) =>
          !project.project_assets?.some((asset) => asset.asset_id === photo.id),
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
    },
    [project.id, project.project_assets, setProject],
  );

  // ---------------------------------------------------------------------------------------------------------------  //

  const refreshAlbum = useCallback(
    async (timeout: number = ALBUM_REFRESH_INTERVAL) => {
      // keep the latest timeout definition.

      if (refreshTimeoutRef.current) clearTimeout(refreshTimeoutRef.current);
      if (!folder) return;

      refreshTimeoutRef.current = setTimeout(async () => {
        try {
          const updatedFolder = await foldersService.getFolderById(folder.id);
          const completedUploads = uploads.filter(
            (upload) => upload.status === FILE_UPLOAD_STATUS.COMPLETED,
          );
          const hiddenUploads = completedUploads.map((upload) => upload.id);
          setHiddenUploadIds(hiddenUploads);
          if (updatedFolder) {
            setFolder(updatedFolder);
            checkExistingFolder(updatedFolder);
          }
        } catch (error) {
          console.warn(error);
          setError(`Failed to refresh album id=${folder.id}: ${error}`);
        } finally {
          if (refreshTimeoutRef.current)
            clearTimeout(refreshTimeoutRef.current);
        }
      }, timeout);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [checkExistingFolder, folder, uploads, setHiddenUploadIds, setFolder],
  );

  /*------------------------------------------------------------------------------------------------------------------*/

  useEffect(() => {
    const fetchBrief = async () => {
      try {
        const token = await getToken({ template: "ClikJWT" });
        if (token) {
          await apiService.setAuthToken(token);
        }
        const fetchedBrief = await briefService.getBrief(project.id);
        if (fetchedBrief) {
          setBrief(fetchedBrief);
        }
      } catch (error) {
        console.warn("No existing brief found for project:", error);
      } finally {
        setBriefLoaded(true);
      }
    };

    fetchBrief();
  }, [project.id, getToken]);

  useEffect(() => {
    if (folderUploads.length > 0) {
      refreshAlbum(ALBUM_REFRESH_INTERVAL);
    }
  }, [folderUploads, uploads, refreshAlbum]);

  useEffect(() => {
    if (folder) {
      checkExistingFolder(folder);
    }
  }, [folder, checkExistingFolder]);

  const isUploading = folderUploads.length > 0;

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
    handleGoogleDriveUpload: () => Promise<void>;
    handleDropBoxUpload: (files: FileData[]) => Promise<void>;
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

  const handleBriefSubmit = useCallback(
    async (briefData: Partial<Brief>) => {
      try {
        const userPromptBriefData = {
          project_id: project.id,
          user_prompt: briefData.user_prompt || "",
        };

        const submittedBrief =
          await briefService.submitBrief(userPromptBriefData);
        if (submittedBrief) {
          setBrief(submittedBrief);
        }
        setShowBriefForm(false);
      } catch (error) {
        console.error("Failed to submit brief:", error);
        setError("Failed to submit brief. Please try again.");
      }
    },
    [project.id],
  );

  const handleCloseBriefForm = useCallback(() => {
    setShowBriefForm(false);
  }, []);

  const handleNextStep = useCallback(() => {
    // Only proceed to next step if both conditions are met:
    // 1. Upload is not in progress (!isUploading)
    // 2. Brief has been submitted (brief?.submitted)
    // 3. The user doesn't have the brief form open (showBriefForm)
    if (!isUploading && brief?.submitted && !showBriefForm) {
      nextStep?.();
    }
  }, [nextStep, isUploading, brief?.submitted, showBriefForm]);

  // ---------------------------------------------------------------------------------------------------------------  //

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

  useEffect(() => {
    poolingIntervalRef.current = setInterval(() => {
      const pendingAssets = sortedAssets.filter((asset) =>
        [
          "FILE_SAVED",
          "META_DATA_SAVED",
          "TRANSCODINGS_SAVED",
          "GEMINI_FILE_ACTIVE",
        ].includes(asset.upload_status),
      );
      if (pendingAssets.length > 0) {
        refreshAlbum(0);
      } else {
        clearInterval(poolingIntervalRef.current!);
      }
    }, 10_000);
    return () => {
      if (poolingIntervalRef.current) clearInterval(poolingIntervalRef.current);
    };
  }, [sortedAssets, refreshAlbum]);

  useEffect(() => {
    if (
      briefLoaded &&
      sortedAssets.length > 0 &&
      !brief?.submitted &&
      !hasTriggeredBriefForm.current
    ) {
      setShowBriefForm(true);
      hasTriggeredBriefForm.current = true;
    }
  }, [briefLoaded, sortedAssets, brief?.submitted]);

  if (!visible) return null;

  return (
    <div className="flex flex-col h-full relative">
      <div className="flex flex-col md:flex-row p-4 gap-4 md:gap-8">
        {/* Left Card: Drag & Drop */}
        <div
          role="region"
          aria-label="File upload area"
          className={`w-full md:flex-1 flex flex-col items-center justify-center 
                      border-2 border-dashed ${isDragging ? "border-green-500" : "border-neutral-500"} 
                      rounded-md p-4 md:p-6 transition-colors duration-300 mb-4 md:mb-0 bg-neutral-800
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
            {isUploading
              ? "Uploading files..."
              : isMobile
                ? "Upload from camera roll"
                : "Drag and drop files here"}
          </p>
          <p className="text-base text-neutral-400 mb-4 hidden lg:flex">
            - OR -
          </p>
          <FileUploader
            folder={folder}
            onUpload={handleOnFileUploadFinished}
            ref={fileUploaderRef}
            simpleUploader={isMobile}
            projectId={project.id}
            skipDuplicates={skipDuplicates}
            existingFileNames={existingFileNames}
          />
          <div className="mt-4 flex items-center gap-2 text-sm text-neutral-300">
            <input
              id="skip-duplicates"
              type="checkbox"
              checked={skipDuplicates}
              onChange={(event) => setSkipDuplicates(event.target.checked)}
              className="h-4 w-4 rounded border-neutral-600 bg-neutral-800 text-white focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-neutral-900"
            />
            <Label htmlFor="skip-duplicates" className="cursor-pointer">
              Skip duplicates
            </Label>
          </div>
        </div>

        <div
          role="region"
          aria-label="Library search area"
          className="w-full hidden md:flex-1 lg:flex flex-col items-center justify-center
        bg-neutral-700 rounded-md p-4 md:p-6 gap-4 border border-neutral-300"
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
      <div className="flex-1 p-4 md:p-8 text-white">
        {error && (
          <div
            role="alert"
            className="bg-red-500 text-white p-4 rounded-md mb-4"
          >
            {error}
          </div>
        )}
        <VideoItemGrid sortedAssets={sortedAssets} />
      </div>
      <ProcessingStatus
        project={project}
        folder={folder}
        nextStep={handleNextStep}
        showIfCompleted
      />

      {/* Brief Form Modal */}
      {showBriefForm && (
        <BriefFormModal
          projectId={project.id}
          existingBrief={brief}
          onSubmit={handleBriefSubmit}
          onClose={brief?.submitted ? handleCloseBriefForm : undefined}
        />
      )}

      {/* Floating Brief Button */}
      {sortedAssets.length > 0 && !showBriefForm && (
        <TooltipProvider delayDuration={300}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => setShowBriefForm(true)}
                className="fixed bottom-20 left-10 bg-white text-black rounded-full p-4 shadow-lg hover:bg-neutral-200 transition-colors z-40"
                aria-label="Open video brief"
              >
                <FileText className="w-6 h-6" />
              </button>
            </TooltipTrigger>
            <TooltipContent
              side="right"
              className="bg-neutral-900 text-white border border-neutral-700"
            >
              <p>Video Brief</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </div>
  );
}
