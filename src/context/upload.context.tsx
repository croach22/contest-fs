"use client";
import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
} from "react";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { useSession, useUser } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";

import { FileDetails } from "@/types/fileUploder";
import FileUploadingProgress from "@/components/file-uploading-progress/fileUploadingProgress";

interface IUploadContext {
  uploads: FileDetails[];
  setUploads: (
    uploads: FileDetails[] | ((uploads: FileDetails[]) => FileDetails[]),
  ) => void;
  addUpload: (
    upload: FileDetails,
    callbacks?: {
      onProgress?: (
        fileDetails?: FileDetails,
        percentage?: number,
        timeLeft?: number,
      ) => void;
      onError?: () => void;
      onFinished?: () => void;
    },
    existingUpload?: FileDetails,
  ) => Promise<void>;
  hiddenUploadIds: string[];
  setHiddenUploadIds: (hiddenUploadIds: string[]) => void;
  visible: boolean;
  setVisible: React.Dispatch<React.SetStateAction<boolean>>;
  totalPercentage: number;
  totalTimeLeft: number;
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
  const { user } = useUser();

  // Memoize total percentage and time remaining calculations
  const totalPercentage = useMemo(() => {
    const activeUploads = uploads.filter(
      (upload) => upload.status === FILE_UPLOAD_STATUS.IN_PROGRESS,
    );
    if (activeUploads.length === 0) return 0;

    const total = activeUploads.reduce(
      (sum, upload) => sum + (upload.progress || 0),
      0,
    );
    return Math.round(total / activeUploads.length);
  }, [uploads]);

  const totalTimeLeft = useMemo(() => {
    const activeUploads = uploads.filter(
      (upload) => upload.status === FILE_UPLOAD_STATUS.IN_PROGRESS,
    );
    if (activeUploads.length === 0) return 0;

    return Math.max(...activeUploads.map((upload) => upload.timeLeft || 0));
  }, [uploads]);

  // Memoize state update functions
  const handleSetUploads = useCallback(
    (
      uploadsOrUpdater:
        | FileDetails[]
        | ((prevUploads: FileDetails[]) => FileDetails[]),
    ) => {
      setUploads(uploadsOrUpdater);
    },
    [],
  );

  const handleSetHiddenUploadIds = useCallback((ids: string[]) => {
    setHiddenUploadIds(ids);
  }, []);

  const handleSetVisible = useCallback(
    (value: React.SetStateAction<boolean>) => {
      setVisible(value);
    },
    [],
  );

  const addUpload = useCallback(
    async (
      fileDetails: FileDetails,
      callbacks?: {
        onProgress?: (
          fileDetails?: FileDetails,
          percentage?: number,
          timeLeft?: number,
        ) => void;
        onError?: (fileDetails?: FileDetails) => void;
        onFinished?: (fileDetails?: FileDetails) => void;
      },
      existingUpload?: FileDetails,
    ) => {
      const { onProgress, onError, onFinished } = callbacks ?? {};

      fileDetails.uploader.onProgress(
        ({ percentage, timeLeft }: Partial<OnFinishUploadArgs>) => {
          // fileDetails.status = FILE_UPLOAD_STATUS.IN_PROGRESS;
          handleSetUploads((prevUploads: FileDetails[]) => {
            return prevUploads.map((upload: FileDetails) =>
              upload.id === fileDetails.id
                ? {
                    ...upload,
                    progress: percentage,
                    timeLeft,
                    status: FILE_UPLOAD_STATUS.IN_PROGRESS,
                  }
                : upload,
            ) as FileDetails[];
          });

          if (onProgress) onProgress(fileDetails, percentage, timeLeft);
        },
      );

      fileDetails.uploader.onError(() => {
        fileDetails.status = FILE_UPLOAD_STATUS.FAILED;
        handleSetUploads((prevUploads) =>
          prevUploads.map((upload) =>
            upload.id === fileDetails.id
              ? { ...upload, status: FILE_UPLOAD_STATUS.FAILED }
              : upload,
          ),
        );

        if (onError) onError(fileDetails);
      });

      fileDetails.uploader.onFinished(() => {
        handleSetUploads((prevUploads) =>
          prevUploads.map((upload) =>
            upload.id === fileDetails.id
              ? { ...upload, status: FILE_UPLOAD_STATUS.COMPLETED }
              : upload,
          ),
        );

        if (onFinished)
          onFinished({ ...fileDetails, status: FILE_UPLOAD_STATUS.COMPLETED });
      });

      handleSetUploads((prevUploads) => [
        ...prevUploads.filter((file) => file.id !== existingUpload?.id),
        fileDetails,
      ]);

      await fileDetails.uploader.start(
        user?.id ?? "",
        organizationDetails?.id,
        fileDetails?.asset?.album_id,
      );
    },
    [handleSetUploads, organizationDetails?.id, user?.id],
  );

  // Memoize context value
  const contextValue = useMemo(
    () => ({
      uploads,
      setUploads: handleSetUploads,
      addUpload,
      hiddenUploadIds,
      setHiddenUploadIds: handleSetHiddenUploadIds,
      visible,
      setVisible: handleSetVisible,
      totalPercentage,
      totalTimeLeft,
    }),
    [
      uploads,
      handleSetUploads,
      addUpload,
      hiddenUploadIds,
      handleSetHiddenUploadIds,
      visible,
      handleSetVisible,
      totalPercentage,
      totalTimeLeft,
    ],
  );

  const handleCancelClik = async (fileDetails: FileDetails) => {
    fileDetails.uploader.cancel();

    setUploads((uploads) => {
      return uploads.map((file: FileDetails) => {
        if (file.id === fileDetails.id) {
          file.status = FILE_UPLOAD_STATUS.CANCELLED;
          return file;
        }
        return file;
      });
    });
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const setUploadsOnProgress = (
    uploads: FileDetails[],
    fileDetails: FileDetails,
    percentage: number,
    timeLeft: number,
  ) => {
    console.info("UploadProvider: setUploadsOnProgress", {
      previousUploads: uploads,
      fileDetails,
      percentage,
      timeLeft,
    });

    return uploads.map((detail) => {
      return detail.id === fileDetails.id
        ? {
            ...detail,
            progress: percentage,
            status: FILE_UPLOAD_STATUS.IN_PROGRESS,
            timeLeft,
          }
        : detail;
    });
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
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

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const setUploadsOnFinish: (
    previousDetails: FileDetails[],
    fileDetails: FileDetails,
  ) => FileDetails[] = (
    previousDetails: FileDetails[],
    fileDetails: FileDetails,
  ) => {
    return previousDetails.map((detail) =>
      detail.id === fileDetails.id
        ? { ...detail, status: FILE_UPLOAD_STATUS.COMPLETED }
        : detail,
    );
  };

  return (
    <UploadContext.Provider value={contextValue}>
      {children}
      {uploads.length > 0 && visible ? (
        <FileUploadingProgress
          allFiles={uploads}
          onCancelUpload={handleCancelClik}
        />
      ) : null}
    </UploadContext.Provider>
  );
}

// Use app hook
export const useUploadContext = (visible = true) => {
  const context = useContext(UploadContext);
  context.setVisible(visible);
  return context;
};

export interface OnFinishUploadArgs {
  sent?: number;
  percentage?: number;
  total?: number;
  timeLeft?: number;
}
