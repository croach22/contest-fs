"use client";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Album } from "@/types/album";
import type { Project } from "@/types/project";
import { Button } from "@/components/ui/button";
import { useUploadContext } from "@/context/upload.context";
import { FileDetails } from "@/types/fileUploder";
import { getAverageProcessingProgress, getTimeLeftForProcessing } from "@/utils/assetProcessing";
import { formatRemaingTime } from '@/lib/utils';


interface ProcessingStatusProps {
  project: Project;
  folder: Album;
  nextStep?: () => void;
}

export default function ProcessingStatus({
  project,
  folder,
  nextStep,
}: Readonly<ProcessingStatusProps>) {
  const { uploads, hiddenUploadIds } =
    useUploadContext();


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
      (project?.project_assets == null || project.project_assets.length === 0) &&
      albumUploads.length === 0
    );
  }, [project?.project_assets, folder.photos, albumUploads]);

  const handleNextStep = useCallback(() => {
    nextStep?.();
  }, [nextStep]);

  useEffect(() => {
    const interval = setInterval(() => {
      
      const assets = project.project_assets?.map((pa) => pa.photos).filter((a) => a !== undefined) ?? [];
      const folderAssets = folder.photos?.filter((a) => a !== undefined) ?? [];
      const uploadsAssets = folderUploads.map((up) => up.asset);
      const allAssets = [...assets, ...folderAssets, ...uploadsAssets];
        
      const progress = getAverageProcessingProgress(allAssets);

      setProcessingProgress(progress);
      setTimeLeft(getTimeLeftForProcessing(progress, 10_000));
      if (progress === 100) {
        clearInterval(interval);
      }
    }
    , 1000);
    return () => clearInterval(interval);
  }, [
    project.project_assets,
    folder.photos,
    folderUploads,
  ]);



  return (
      <div className="p-4 mt-auto relative">
        {/* PROCESSING BAR */}
        {!isEmpty ? (
          <>
            <div className="fixed max-w-[calc(100vw-8rem)] h-20 bottom-0 flex items-center gap-4 w-full pl-4 bg-neutral-900 justify-between">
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
                  <div className='text-neutral-600 text-sm min-w-36'>
                    {formatRemaingTime(timeLeft)} remaining
                  </div>
                  ) : (
                  <Button
                    className="border bg-[#38D535] border-none text-white font-bold w-full md:w-auto"
                    onClick={handleNextStep}
                    type="button"
                  >
                    Continue
                  </Button>
                )}
            </div>
            <div className="absolute top-0 left-0 w-full h-20" />
          </>
        ) : (
          <div className="w-full">
            <div className="text-center">
              Upload or select media to get started
            </div>
          </div>
        )}
      </div>
  )
}
