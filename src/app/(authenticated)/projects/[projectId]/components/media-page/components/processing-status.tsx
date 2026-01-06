"use client";
import React, { useEffect, useMemo, useState } from "react";
import type { Album } from "@/types/album";
import type { Project } from "@/types/project";
import { Button } from "@/components/ui/button";
import { useUploadContext } from "@/context/upload.context";
import { FileDetails } from "@/types/fileUploader";
import {
  getAverageProcessingProgress,
  getProcessingTimeLeft,
} from "@/utils/assetProcessing";
import { formatSecondTimeReadable } from "@/lib/utils";
import {
  ASSET_UPLOAD_STATUS,
  FILE_UPLOAD_STATUS,
} from "@/interfaces/common-enums";

interface ProcessingStatusProps {
  project: Project;
  folder: Album;
  nextStep?: () => void;
  showIfCompleted?: boolean;
}

export default function ProcessingStatus({
  project,
  folder,
  nextStep,
  showIfCompleted = false,
}: Readonly<ProcessingStatusProps>) {
  const PROCESSING_TEXT =
    "Our AI is now processing your footage. We'll email you when your video draft is ready!";
  const { uploads, hiddenUploadIds } = useUploadContext();

  // Upload states
  const [uploadingProgress, setUploadingProgress] = useState(0);
  const [uploadingTimeLeft, setUploadingTimeLeft] = useState(0);

  // Processing states
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingTimeLeft, setProcessingTimeLeft] = useState(0);

  const albumUploads: FileDetails[] = useMemo(() => {
    return uploads.filter(
      (up) =>
        up.albumDetails?.id === folder.id &&
        up.status !== FILE_UPLOAD_STATUS.SKIPPED,
    );
  }, [folder.id, uploads]);

  const folderUploads = useMemo(() => {
    return albumUploads.filter(
      (upload) =>
        !hiddenUploadIds.includes(upload.id) &&
        upload.status !== FILE_UPLOAD_STATUS.SKIPPED,
    );
  }, [hiddenUploadIds, albumUploads]);

  const isEmpty = useMemo(() => {
    return (
      !folder.photos?.length &&
      (project?.project_assets == null ||
        project.project_assets.length === 0) &&
      albumUploads.length === 0
    );
  }, [project?.project_assets, folder.photos, albumUploads]);

  const unfinishedFolderAssets = useMemo(() => {
    return (
      folder?.photos?.filter(
        (asset) => asset.upload_status !== ASSET_UPLOAD_STATUS.COMPLETED,
      ) ?? []
    );
  }, [folder.photos]);

  // Handle upload progress
  useEffect(() => {
    if (folderUploads.length === 0) {
      setUploadingProgress(100);
      setUploadingTimeLeft(0);
      return;
    }
    const progress = folderUploads.reduce((total, upload) => {
      if (upload.status === FILE_UPLOAD_STATUS.COMPLETED) {
        return total + 100;
      }
      if (upload.status === FILE_UPLOAD_STATUS.IN_PROGRESS) {
        return total + upload.progress;
      }
      return total;
    }, 0);

    const totalTimeLeft = folderUploads.reduce((total, upload) => {
      if (upload.status === FILE_UPLOAD_STATUS.COMPLETED) {
        return total;
      }
      return total + upload.timeLeft;
    }, 0);

    setUploadingProgress(progress / folderUploads.length);
    setUploadingTimeLeft(totalTimeLeft);
  }, [folderUploads]);

  // Handle processing progress (only after uploads are complete)
  useEffect(() => {
    if (uploadingProgress < 100) {
      return; // Don't start processing until uploads are done
    }

    const interval = setInterval(() => {
      const assets =
        project.project_assets
          ?.map((pa) => pa.photos)
          .filter((a) => a !== undefined) ?? [];
      const folderAssets = folder.photos?.filter((a) => a !== undefined) ?? [];
      const uploadAssets = folderUploads
        .filter(
          (upload) =>
            !hiddenUploadIds.includes(upload.id) &&
            upload.status === FILE_UPLOAD_STATUS.COMPLETED,
        )
        .map((upload) => upload.asset);
      const allAssets = [...assets, ...folderAssets, ...uploadAssets];

      const progress = getAverageProcessingProgress(allAssets);

      setProcessingProgress(progress);
      setProcessingTimeLeft(getProcessingTimeLeft(allAssets));

      if (
        folderAssets.length > 0 &&
        folderAssets.every(
          (upload) => upload.upload_status === ASSET_UPLOAD_STATUS.COMPLETED,
        )
      ) {
        nextStep?.();
      }
      if (progress === 100) {
        clearInterval(interval);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [
    uploadingProgress,
    project.project_assets,
    folder.photos,
    folderUploads,
    hiddenUploadIds,
    nextStep,
  ]);

  // Determine current phase
  const isUploading = uploadingProgress < 100;
  const isProcessing = uploadingProgress === 100 && processingProgress < 100;
  const isComplete = uploadingProgress === 100 && processingProgress === 100;

  if (
    !showIfCompleted &&
    (isEmpty || (isComplete && unfinishedFolderAssets.length === 0))
  ) {
    return null;
  }

  return (
    <div className="mt-auto relative w-full h-24 lg:h-16 min-h-16">
      {!isEmpty ? (
        <div className="fixed h-24 lg:h-16 bottom-0 flex-col lg:flex-row flex lg:items-center gap-4 w-full px-4 py-2 bg-neutral-900 lg:justify-between z-30 border-t border-neutral-600">
          <div className="text-white font-semibold">
            {isUploading
              ? "Uploading your assets"
              : isProcessing
                ? "Processing your assets"
                : unfinishedFolderAssets.length
                  ? "Indexing your assets"
                  : "Processing complete!"}
          </div>
          <div className="flex items-center gap-2 lg:gap-4 w-full lg:w-[80%] lg:justify-end">
            {/* Show upload progress bar */}
            {isUploading && (
              <div className="w-full bg-neutral-700 rounded-full h-4">
                <div
                  className="bg-green-500 h-4 rounded-full transition-all duration-500 ease-in-out"
                  style={{ width: `${uploadingProgress}%` }}
                />
              </div>
            )}

            {/* Show processing progress bar (desktop only) */}
            {isProcessing && (
              <>
                <div className="hidden lg:block w-full bg-neutral-700 rounded-full h-4">
                  <div
                    className="bg-blue-500 h-4 rounded-full transition-all duration-500 ease-in-out"
                    style={{ width: `${processingProgress}%` }}
                  />
                </div>
                <div className="lg:hidden text-neutral-200 text-sm">
                  {PROCESSING_TEXT}
                </div>
              </>
            )}

            {/* Show message when processing is complete but still indexing */}
            {isComplete && unfinishedFolderAssets.length > 0 && (
              <div className="text-neutral-200 text-sm">{PROCESSING_TEXT}</div>
            )}

            {/* Show time remaining */}
            {isUploading && uploadingTimeLeft > 0 && (
              <div className="text-neutral-600 text-sm min-w-36">
                {formatSecondTimeReadable(uploadingTimeLeft)} remaining
              </div>
            )}
            {isProcessing && processingTimeLeft > 0 && (
              <div className="hidden lg:block text-neutral-600 text-sm min-w-36">
                {formatSecondTimeReadable(processingTimeLeft)} remaining
              </div>
            )}

            {/* Continue button */}
            {!unfinishedFolderAssets.length && isComplete && nextStep && (
              <Button
                className="border bg-[#38D535] border-none text-white font-bold w-full md:w-auto"
                onClick={nextStep}
                type="button"
                disabled={folderUploads.length > 0}
              >
                Continue
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="w-full">
          <div className="text-center">
            Upload or select media to get started
          </div>
        </div>
      )}
    </div>
  );
}
