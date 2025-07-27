"use client";
import React, { useEffect, useMemo, useState } from "react";
import type { Album } from "@/types/album";
import type { Project } from "@/types/project";
import { Button } from "@/components/ui/button";
import { useUploadContext } from "@/context/upload.context";
import { FileDetails } from "@/types/fileUploder";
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
  const { uploads, hiddenUploadIds } = useUploadContext();

  const [processingProgress, setProcessingProgress] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);

  const albumUploads: FileDetails[] = useMemo(() => {
    return uploads.filter((up) => up.albumDetails?.id === folder.id);
  }, [folder.id, uploads]);

  const folderUploads = useMemo(() => {
    return albumUploads.filter(
      (upload) => !hiddenUploadIds.includes(upload.id),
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

  useEffect(() => {
    if (folderUploads.length === 0) {
      setProcessingProgress(100);
      setTimeLeft(0);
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

    setProcessingProgress(progress / folderUploads.length);
    setTimeLeft(totalTimeLeft);
  }, [folderUploads]);

  const unfinishedFolderAssets = useMemo(() => {
    return (
      folder?.photos?.filter(
        (asset) => asset.upload_status !== ASSET_UPLOAD_STATUS.COMPLETED,
      ) ?? []
    );
  }, [folder.photos]);

  useEffect(() => {
    if (unfinishedFolderAssets.length > 0 && processingProgress === 100) {
      nextStep?.();
    }
  }, [unfinishedFolderAssets, processingProgress, nextStep]);

  if (
    !showIfCompleted &&
    (isEmpty || processingProgress === 100 || processingProgress === 0)
  ) {
    return null;
  }

  return (
    <div className="mt-auto relative w-full h-24 lg:h-16 min-h-16">
      {!isEmpty ? (
        <div className="fixed h-24 lg:h-16 bottom-0 flex-col lg:flex-row flex lg:items-center gap-4 w-full px-4 py-2 bg-neutral-900 lg:justify-between z-30 border-t border-neutral-600">
          <div className="text-white font-semibold">
            {processingProgress === 100
              ? unfinishedFolderAssets.length
                ? "Indexing your assets"
                : "Processing complete!"
              : "Uploading your assets"}
          </div>
          <div className="flex items-center gap-2 lg:gap-4 w-full lg:w-[80%] lg:justify-end">
            {processingProgress < 100 && (
              <div className="w-full bg-neutral-700 rounded-full h-4">
                <div
                  className="bg-green-500 h-4 rounded-full transition-all duration-500 ease-in-out"
                  style={{ width: `${processingProgress}%` }}
                />
              </div>
            )}
            {processingProgress >= 100 && unfinishedFolderAssets.length > 0 && (
              <div className="text-neutral-200 text-sm">
                Our AI is now processing your footage. We’ll email you when your
                video draft is ready!
              </div>
            )}
            {timeLeft > 0 && (
              <div className="text-neutral-600 text-sm min-w-36">
                {formatSecondTimeReadable(timeLeft)} remaining
              </div>
            )}
            {!unfinishedFolderAssets.length &&
              processingProgress === 100 &&
              nextStep && (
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
