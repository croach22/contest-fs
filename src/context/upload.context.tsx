"use client";
import React, { createContext, useContext, useRef, useState } from "react";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { useSession, useUser } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";

import { FileDetails } from "@/types/fileUploder";
import FileUploadingProgress from "@/components/file-uploading-progress";

const SPEED_UPDATE_INTERVAL = 1000; // ms
const SPEED_SMOOTHING_ALPHA = 0.1;

interface IUploadContext {
  uploads: FileDetails[];
  setUploads: (
    uploads: FileDetails[] | ((uploads: FileDetails[]) => FileDetails[]),
  ) => void;
  addUpload: (
    upload: FileDetails,
    callbacks?: {
      onProgress?: () => void;
      onError?: () => void;
      onFinished?: () => void;
    },
    existingUpload?: FileDetails,
  ) => Promise<void>;
  hiddenUploadIds: string[];
  setHiddenUploadIds: (hiddenUploadIds: string[]) => void;
  visible: boolean;
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
  speed: number;
}

export const UploadContext = createContext<IUploadContext>(
  {} as IUploadContext,
);

export default function UploadProvider({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { session } = useSession();
  const organizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );

  const [uploads, setUploads] = useState<FileDetails[]>([]);
  const [hiddenUploadIds, setHiddenUploadIds] = useState<string[]>([]);
  const [visible, setVisible] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(0);
  const { user } = useUser();
  // Speed smoothing refs
  const smoothedSpeedRef = useRef<number>(0);
  const lastSpeedUpdateRef = useRef<number>(Date.now());

  const handleCancelClik = async (fileDetails: FileDetails) => {
    fileDetails.uploader.cancel();
    setUploads(
      uploads.map((file: FileDetails) => {
        if (file.id === fileDetails.id) {
          file.status = FILE_UPLOAD_STATUS.CANCELLED;
          return file;
        }
        return file;
      }),
    );
  };

  const setUploadsOnProgress = (
    previousDetails: FileDetails[],
    fileDetails: FileDetails,
    percentage: number,
    timeLeft: number,
  ) => {
    return previousDetails.map((previousDetails) =>
      previousDetails.id === fileDetails.id
        ? {
            ...previousDetails,
            progress: percentage,
            status: FILE_UPLOAD_STATUS.IN_PROGRESS,
            timeLeft,
          }
        : previousDetails,
    );
  };

  const setUploadsOnError = (
    previousDetails: FileDetails[],
    fileDetails: FileDetails,
  ) => {
    return previousDetails.map((previousDetails) =>
      previousDetails.id === fileDetails.id
        ? { ...previousDetails, status: FILE_UPLOAD_STATUS.FAILED }
        : previousDetails,
    );
  };

  const setUploadsOnFinish = (
    previousDetails: FileDetails[],
    fileDetails: FileDetails,
  ) => {
    return previousDetails.map((previousDetails) =>
      previousDetails.id === fileDetails.id
        ? { ...previousDetails, status: FILE_UPLOAD_STATUS.COMPLETED }
        : previousDetails,
    );
  };

  const addUpload = async (
    fileDetails: FileDetails,
    callbacks?: {
      onProgress?: () => void;
      onError?: () => void;
      onFinished?: () => void;
    },
    existingUpload?: FileDetails,
  ) => {
    const { onProgress, onError, onFinished } = callbacks ?? {};
    fileDetails.uploader.onProgress(
      ({ percentage, timeLeft, speed: newSpeed }) => {
        if (percentage >= 20) {
          const now = Date.now();
          if (now - lastSpeedUpdateRef.current > SPEED_UPDATE_INTERVAL) {
            // Exponential smoothing
            smoothedSpeedRef.current =
              smoothedSpeedRef.current * (1 - SPEED_SMOOTHING_ALPHA) +
              newSpeed * SPEED_SMOOTHING_ALPHA;
            setSpeed(Math.round(smoothedSpeedRef.current));
            lastSpeedUpdateRef.current = now;
          }
        }

        setUploads((prevFiles) =>
          setUploadsOnProgress(prevFiles, fileDetails, percentage, timeLeft),
        );
        if (onProgress) onProgress();
      },
    );

    fileDetails.uploader.onError(() => {
      setUploads((prevFiles) => setUploadsOnError(prevFiles, fileDetails));
      if (onError) onError();
    });

    fileDetails.uploader.onFinished(() => {
      setUploads((prevFiles) => setUploadsOnFinish(prevFiles, fileDetails));
      if (onFinished) onFinished();
    });
    setUploads((previousFiles) => [
      ...previousFiles.filter((file) => file.id !== existingUpload?.id),
      fileDetails,
    ]);
    await fileDetails.uploader.start(
      user?.id ?? "",
      organizationDetails?.id,
      fileDetails?.asset?.album_id,
    );
  };

  return (
    <UploadContext.Provider
      value={{
        uploads,
        setUploads,
        addUpload,
        hiddenUploadIds,
        setHiddenUploadIds,
        visible,
        setVisible,
        speed,
      }}
    >
      <>
        {children}
        {uploads.length > 0 && visible ? (
          <FileUploadingProgress
            allFiles={uploads}
            onCancelUpload={handleCancelClik}
            speed={speed}
          />
        ) : null}
      </>
    </UploadContext.Provider>
  );
}

// Use app hook
export const useUploadContext = () => {
  return useContext(UploadContext);
};
