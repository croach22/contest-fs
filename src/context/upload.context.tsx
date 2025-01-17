"use client";
import React, { createContext, useContext, useRef, useState } from "react";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { useSession, useUser } from "@clerk/nextjs";
import { getLastActiveOrganizationDetails } from "@/lib/utils";

import {
  FileDetails,
} from "@/types/fileUploder";
import FileUploadingProgress from '@/components/file-uploading-progress/fileUploadingProgress';

interface IUploadContext {
  uploads: FileDetails[];
  setUploads: (uploads: FileDetails[] | ((uploads: FileDetails[]) => FileDetails[])) => void;
  addUpload: (upload: FileDetails) => Promise<void>;
}

export const UploadContext = createContext<IUploadContext>(
  {} as IUploadContext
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
  const { user } = useUser();

  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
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
      removeLoadingPhoto(fileDetails);
  };

  const addUpload = async (fileDetails: FileDetails) => {
    fileDetails.uploader.onProgress(({ percentage, timeLeft }) => {
      setUploads((prevFiles) =>
        prevFiles.map((previousDetails) =>
          previousDetails.id === fileDetails.id
            ? { ...previousDetails, progress: percentage, status: FILE_UPLOAD_STATUS.IN_PROGRESS, timeLeft }
            : previousDetails,
        ),
      );
    });

    fileDetails.uploader.onError(() => {
      setUploads((prevFiles) =>
        prevFiles.map((previousDetails) =>
          previousDetails.id === fileDetails.id
            ? { ...previousDetails, status: FILE_UPLOAD_STATUS.FAILED }
            : previousDetails,
        ),
      );
      removeLoadingPhoto(fileDetails);
    });

    fileDetails.uploader.onFinished(() => {
      setUploads((prevFiles) =>
        prevFiles.map((previousDetails) =>
          previousDetails.id === fileDetails.id
            ? { ...previousDetails, status: FILE_UPLOAD_STATUS.COMPLETED }
            : previousDetails,
        ),
      );
      removeLoadingPhoto(fileDetails);
    });
    setUploads((previousFile) => [...previousFile, fileDetails]);
    await fileDetails.uploader.start(user?.id ?? "", organizationDetails?.id);
  };

  const removeLoadingPhoto = (fileDetails: FileDetails) => {
    if (refreshTimeoutRef.current) {
      clearTimeout(refreshTimeoutRef.current);
    }

    refreshTimeoutRef.current = setTimeout(() => {
      refreshAlbumDetails(fileDetails);
    }, 10000);
  }

  const refreshAlbumDetails = (fileDetails: FileDetails) => {
    albumsFolderStore.fetchSelectedFolderDetails(
      fileDetails.albumDetails?.id ?? albumsFolderStore.albums[0].id,
    )
  }


  return (
    <UploadContext.Provider
      value={{
        uploads,
        setUploads,
        addUpload,
      }}
    >
    <>
      {children}
      {uploads.length > 0 ? (
        <FileUploadingProgress
          allFiles={uploads}
          onCancelUpload={handleCancelClik}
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
