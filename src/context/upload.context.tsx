"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { useUser } from "@clerk/nextjs";

import { FileDetails } from "@/types/fileUploader";
import FileUploadingProgress from "@/components/file-uploading-progress";
import { useAuthContext } from "./auth.context";
import { usePostHogTracking } from "./posthog.context";

const SPEED_UPDATE_INTERVAL = 1000; // ms
const SPEED_UPDATE_UPLOAD_THRESHOLD = 10_000_000; // bytes
const SPEED_UPDATE_PERCENTAGE_THRESHOLD = 20; // percentage
const SPEED_SMOOTHING_ALPHA = 0.1;

const SIMULTANEOUS_UPLOADS = 1;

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

// Function to get the upload limit based on the number of in-progress uploads
// This will limit the number of concurrent uploads to SIMULTANEOUS_UPLOADS
const getUploadAvailability = (uploads: FileDetails[]) => {
  const inProgressUploads = uploads.filter(
    (upload) => upload.status === FILE_UPLOAD_STATUS.IN_PROGRESS,
  );
  return Math.max(0, SIMULTANEOUS_UPLOADS - inProgressUploads.length);
};

export default function UploadProvider({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { organizationDetails } = useAuthContext();
  const { trackContentUploaded } = usePostHogTracking();

  const [uploads, setUploads] = useState<FileDetails[]>([]);
  const [hiddenUploadIds, setHiddenUploadIds] = useState<string[]>([]);
  const [visible, setVisible] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(0);
  const { user } = useUser();
  // Speed smoothing refs
  const smoothedSpeedRef = useRef<number>(0);
  const lastSpeedUpdateRef = useRef<number>(Date.now());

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

  useEffect(() => {
    const uploadLimit = getUploadAvailability(uploads);
    if (uploadLimit > 0) {
      const nextUpload = uploads.find(
        (upload) => upload.status === FILE_UPLOAD_STATUS.SCHEDULED,
      );

      if (nextUpload) {
        nextUpload.uploader.start(
          organizationDetails?.id,
          nextUpload?.asset?.album_id,
          nextUpload?.projectId,
        );
        setUploads((prevFiles) =>
          prevFiles.map((file) =>
            file.id === nextUpload?.id
              ? { ...file, status: FILE_UPLOAD_STATUS.IN_PROGRESS }
              : file,
          ),
        );
      }
    }
  }, [organizationDetails?.id, uploads, user?.id]);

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
    setUploads((previousFiles) => [
      ...previousFiles.filter((file) => file.id !== existingUpload?.id),
      fileDetails,
    ]);
    fileDetails.uploader.onProgress(
      ({ sent, percentage, timeLeft, speed: newSpeed }) => {
        if (
          sent > SPEED_UPDATE_UPLOAD_THRESHOLD ||
          percentage > SPEED_UPDATE_PERCENTAGE_THRESHOLD
        ) {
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

      // Track upload completion
      trackContentUploaded(
        fileDetails.fileMetadata.name,
        fileDetails.fileMetadata.type,
        fileDetails.fileMetadata.size,
        fileDetails.projectId,
      );

      if (onFinished) onFinished();
    });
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
          <FileUploadingProgress speed={speed} />
        ) : null}
      </>
    </UploadContext.Provider>
  );
}

// Use app hook
export const useUploadContext = () => {
  return useContext(UploadContext);
};
