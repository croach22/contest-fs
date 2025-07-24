"use client";
import React, { useEffect, useMemo, useState } from "react";
import type { Album } from "@/types/album";
import type { Project } from "@/types/project";
import { Button } from "@/components/ui/button";
import { useUploadContext } from "@/context/upload.context";
import { FileDetails } from "@/types/fileUploder";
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
      setTimeLeft(getProcessingTimeLeft(allAssets));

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
    project.project_assets,
    folder.photos,
    folderUploads,
    hiddenUploadIds,
    nextStep,
  ]);

  if (
    !showIfCompleted &&
    (isEmpty || processingProgress === 100 || processingProgress === 0)
  ) {
    return null;
  }

  return (
    <div className="mt-auto relative w-full h-16 min-h-16">
      {!isEmpty ? (
        <div className="fixed h-16 bottom-0 flex items-center gap-4 w-full px-4 bg-neutral-900 justify-between z-30">
          <div className="text-white font-semibold mb-1">
            {processingProgress === 100 ? "Processing complete!" : "Processing"}
          </div>
          {processingProgress !== 100 && (
            <div className="w-full bg-neutral-700 rounded-full h-4">
              <div
                className="bg-green-500 h-4 rounded-full transition-all duration-500 ease-in-out"
                style={{ width: `${processingProgress}%` }}
              />
            </div>
          )}
          {timeLeft > 0 ? (
            <div className="text-neutral-600 text-sm min-w-36">
              {formatSecondTimeReadable(timeLeft)} remaining
            </div>
          ) : (
            nextStep && (
              <Button
                className="border bg-[#38D535] border-none text-white font-bold w-full md:w-auto"
                onClick={nextStep}
                type="button"
                disabled={folderUploads.length > 0}
              >
                Continue
              </Button>
            )
          )}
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
