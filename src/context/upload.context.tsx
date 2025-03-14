"use client";
import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { useSession, useUser } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";

import { FileDetails } from "@/types/fileUploder";
import FileUploadingProgress from "@/components/file-uploading-progress/fileUploadingProgress";
import { ASSET_UPLOAD_STATUS } from "@/types/asset";

export interface UploaderOnFinishArgs {
  sent?: number;
  percentage?: number;
  total?: number;
  timeLeft?: number;
}

const progressUploadStatuses = [
  FILE_UPLOAD_STATUS.START,
  FILE_UPLOAD_STATUS.SCHEDULED,
  FILE_UPLOAD_STATUS.IN_PROGRESS,
  FILE_UPLOAD_STATUS.COMPLETED,
];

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
      onError?: (error?: unknown) => void;
      onFinished?: (fileDetails?: FileDetails) => void;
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

  /**
   * Total Progress Calculation.
   *
   * Allowed status filters activeUploads, the resulting is used for calculation.
   *
   * notes:
   * - Completed allows the upload to contribute with 100%
   * - Start & Scheduled allows adding 0 to total while increasing the division
   */
  const totalPercentage = useMemo(() => {
    const activeUploads = uploads.filter((upload) =>
      progressUploadStatuses.includes(upload.status),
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

  const handleSetHiddenUploadIds = useCallback(
    (ids: string[]) => {
      setHiddenUploadIds(ids);
    },
    [setHiddenUploadIds],
  );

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
          total?: number,
          sent?: number,
        ) => void;
        onError?: (fileDetails?: FileDetails) => void;
        onFinished?: (fileDetails?: FileDetails) => void;
      },
      existingUpload?: FileDetails,
    ) => {
      const { onProgress, onError, onFinished } = callbacks ?? {};

      fileDetails.uploader.onProgress(
        ({
          percentage,
          timeLeft,
          total,
          sent,
        }: Partial<UploaderOnFinishArgs>) => {
          fileDetails.status = FILE_UPLOAD_STATUS.IN_PROGRESS;
          fileDetails.progress = percentage ?? 0;
          fileDetails.timeLeft = timeLeft ?? 0;

          handleSetUploads((prevUploads: FileDetails[]) => {
            return prevUploads.map((upload: FileDetails) =>
              upload.id === fileDetails.id
                ? {
                    ...upload,
                    status: FILE_UPLOAD_STATUS.IN_PROGRESS,
                    progress: percentage,
                    timeLeft,
                  }
                : upload,
            ) as FileDetails[];
          });

          if (onProgress)
            onProgress(fileDetails, percentage, timeLeft, total, sent);
        },
      );

      fileDetails.uploader.onError((error?: unknown) => {
        fileDetails.status = FILE_UPLOAD_STATUS.FAILED;
        handleSetUploads((prevUploads) =>
          prevUploads.map((upload) =>
            upload.id === fileDetails.id
              ? {
                  ...upload,
                  status: FILE_UPLOAD_STATUS.FAILED,
                  errorMessage: `${error}`,
                }
              : upload,
          ),
        );

        if (onError) onError(fileDetails);
      });

      /* Uploader onFinished is invoked after file is uploaded to the server, before cloud and indexing */
      const up = fileDetails.uploader.onFinished(() => {
        console.info(
          `[Upload Context] uploader.onFinished: uploaded file id=${fileDetails.id}]`,
          { up },
        );

        // up and the matching fileDetails.uploader for target id, should be the same.
        handleSetUploads((prevUploads) => {
          return prevUploads.map((upload) =>
            upload.id === fileDetails.id
              ? {
                  ...upload,
                  progress: 100,
                  timeLeft: 0,
                  asset: {
                    ...fileDetails.asset,
                    upload_status: ASSET_UPLOAD_STATUS.FILE_SAVED,
                    ingest_key: fileDetails.uploader.getKey(),
                  },
                  status: FILE_UPLOAD_STATUS.COMPLETED,
                }
              : upload,
          );
        });

        if (onFinished)
          onFinished({ ...fileDetails, status: FILE_UPLOAD_STATUS.COMPLETED });
      });

      setUploads((prevUploads) => {
        console.info(
          `[UploadContext] Adding Upload: fileDetail.is=${fileDetails.id}`,
        );
        return [
          ...prevUploads.filter((file) => file.id !== existingUpload?.id),
          fileDetails,
        ];
      });

      // handleSetUploads((prevUploads) => [
      //   ...prevUploads.filter((file) => file.id !== existingUpload?.id),
      //   fileDetails,
      // ]);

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
    await fileDetails.uploader.cancel();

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
export const useUploadContext = (): IUploadContext => {
  return useContext(UploadContext);
};
