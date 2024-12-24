"use client";
import React, { useRef, useState } from "react";
import { getPresignedURL } from "@/lib/s3Utils";
import { v4 as uuid } from "uuid";
import { Icon } from "@iconify/react/dist/iconify.js";
import FileUploadingProgress from "../file-uploading-progress/fileUploadingProgress";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { useSession, useUser } from "@clerk/nextjs";
import { Album } from "@/types/album";
import { formatFileSize, getLastActiveOrganizationDetails } from "@/lib/utils";
import { observer } from "mobx-react-lite";

const MAX_FILE_SIZE = 5 * 1024 * 1024 * 1024;
const MIN_FILE_DURATION_SECONDS = 4;
const MAX_FILE_DURATION_SECONDS = 2 * 60 * 60;

const ALLOWED_CONTENT_TYPES = [
  "video/mp4",
  "video/x-msvideo",
  "video/quicktime",
  "video/mpeg",
  "video/webm",
  "video/ogg",
  "video/x-matroska",
];
export type fileDetails = {
  id: string;
  file: File;
  progress: number;
  status: FILE_UPLOAD_STATUS;
  albumDetails: Album | null | undefined;
  xhr?: XMLHttpRequest;
  timeLeft: number;
  errorMessage?: string;
};

const FileUploader: React.FC = observer(() => {
  const { session } = useSession();
  const OrganizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );
  const userOrganizationId = OrganizationDetails.id;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showProgressBar, setShowProgressBar] = useState<boolean>(false);
  const handleClick = () => {
    fileInputRef?.current?.click();
  };
  const [filesForUpload, setFilesForUpload] = useState<fileDetails[]>([]);
  const { user } = useUser();

  const handleCancelClik = (fileDetails: fileDetails) => {
    fileDetails.xhr?.abort();
    setFilesForUpload(
      filesForUpload.map((file: fileDetails) => {
        if (file.id === fileDetails.id) {
          file.status = FILE_UPLOAD_STATUS.CANCELLED;
          return file;
        }
        return file;
      }),
    );
  };
  const extractThumbnail = (videoFile: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const videoElement = document.createElement("video");
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context) {
        reject(new Error("Could not get canvas context"));
        return;
      }

      const objectURL = URL.createObjectURL(videoFile);
      videoElement.src = objectURL;

      videoElement.onloadeddata = () => {
        videoElement.currentTime = 2;
      };

      videoElement.onseeked = () => {
        canvas.width = videoElement.videoWidth;
        canvas.height = videoElement.videoHeight;
        context.drawImage(videoElement, 0, 0, canvas.width, canvas.height);
        const thumbnailUrl = canvas.toDataURL();
        resolve(thumbnailUrl);
      };

      videoElement.onerror = () => reject(new Error("Video loading error"));
    });
  };

  const uploadFileAndTrackProgress = async (
    fileDetails: fileDetails,
    presignedUrl: string,
  ) => {
    setShowProgressBar(true);
    if (fileDetails.status === FILE_UPLOAD_STATUS.SCHEDULED) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        fileDetails.xhr = xhr;

        xhr.open("PUT", presignedUrl, true);
        xhr.setRequestHeader("Content-Type", fileDetails.file.type);
        const startTime = Date.now();

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const progress = (event.loaded / event.total) * 100;

            const elapsedTime = (Date.now() - startTime) / 1000;
            const uploadSpeed = event.loaded / elapsedTime; //
            const remainingBytes = event.total - event.loaded;
            const timeLeftInSeconds = remainingBytes / uploadSpeed;

            const status: FILE_UPLOAD_STATUS =
              progress.toFixed(2) == "100"
                ? FILE_UPLOAD_STATUS.COMPLETED
                : FILE_UPLOAD_STATUS.IN_PROGRESS;

            setFilesForUpload((prevFiles) =>
              prevFiles.map((previousDetails) =>
                previousDetails.id === fileDetails.id
                  ? {
                      ...previousDetails,
                      progress,
                      status,
                      timeLeft: timeLeftInSeconds,
                    }
                  : previousDetails,
              ),
            );
          }
        };

        // Handle completion
        xhr.onload = () => {
          if (xhr.status === 200) {
            setFilesForUpload((prevFiles) =>
              prevFiles.map((previousDetails) =>
                previousDetails.id === fileDetails.id
                  ? { ...previousDetails, status: FILE_UPLOAD_STATUS.COMPLETED }
                  : previousDetails,
              ),
            );
            resolve(xhr.responseText);
          } else {
            setFilesForUpload((prevFiles) =>
              prevFiles.map((previousDetails) =>
                previousDetails.id === fileDetails.id
                  ? { ...previousDetails, status: FILE_UPLOAD_STATUS.FAILED }
                  : previousDetails,
              ),
            );
            reject(new Error("Upload failed"));
          }
        };

        // Handle errors
        xhr.onerror = () => reject(new Error("Upload error"));
        xhr.ontimeout = () => reject(new Error("Upload timeout"));

        // Send the file
        xhr.send(fileDetails.file);
      });
    }
  };
  const uploadFile = async (file: File) => {
    const isDuplicate = filesForUpload.some(
      (f) =>
        f.file.name == file.name &&
        ![FILE_UPLOAD_STATUS.COMPLETED, FILE_UPLOAD_STATUS.CANCELLED].includes(
          f.status,
        ),
    );
    if (!isDuplicate) {
      let status: FILE_UPLOAD_STATUS = FILE_UPLOAD_STATUS.SCHEDULED;
      let errorMessage: string = "";
      const videoElement = document.createElement("video");

      videoElement.src = URL.createObjectURL(file);

      videoElement.onloadedmetadata = async () => {
        const videoDuration = Math.floor(videoElement.duration);
        if (!Number.isNaN(videoDuration)) {
          if (
            videoDuration > MAX_FILE_DURATION_SECONDS ||
            videoDuration < MIN_FILE_DURATION_SECONDS ||
            file.size > MAX_FILE_SIZE
          ) {
            status = FILE_UPLOAD_STATUS.CANCELLED;
            if (videoDuration > MAX_FILE_DURATION_SECONDS) {
              errorMessage = `File duration cannot be greater than ${MAX_FILE_DURATION_SECONDS / (60 * 60)} Hours`;
            }
            if (videoDuration < MIN_FILE_DURATION_SECONDS) {
              errorMessage = `File duration must be greater than ${MIN_FILE_DURATION_SECONDS} seconds`;
            }
            if (file.size > MAX_FILE_SIZE) {
              errorMessage = `File size cannot be greater than ${formatFileSize(MAX_FILE_SIZE)}`;
            }
          }
        }

        const fileDetails: fileDetails = {
          id: uuid(),
          file,
          progress: 0,
          status,
          albumDetails:
            albumsFolderStore.selectedAlbumId !== null
              ? albumsFolderStore.selectedAlbumDetails.find(
                  (album: { id: number | null }) =>
                    album.id === albumsFolderStore.selectedAlbumId,
                )
              : albumsFolderStore.albums[0],
          timeLeft: 0,
          errorMessage,
        };

        const thumbnail = await extractThumbnail(file);
        await getPresignedURL(
          file,
          user?.id ?? "",
          userOrganizationId as string,
          async (response: { url: string }) => {
            const videoObject = {
              album_id: null,
              capture_time: null,
              created_time: new Date().toISOString(),
              display_name: "",
              exif: {},
              file_size_bytes: file.size,
              file_type: file.type,
              filename: file.name,
              id: null,
              ingest_key: null,
              organization_id: null,
              transcription: "",
              twelve_labs_id: null,
              upload_status: "PENDING",
              user_id: null,
              variants: {
                p1080: {
                  thumbnail_url: thumbnail,
                },
              },
              video_duration_ms: 0,
            };
            await uploadFileAndTrackProgress(fileDetails, response.url);
            albumsFolderStore.setTempFileLoading(true);
            setTimeout(() => {
              albumsFolderStore.setTempFileUploadLoading(false);
              albumsFolderStore.fetchSelectedFolderDetails(
                albumsFolderStore.selectedAlbumId ||
                  albumsFolderStore.albums[0].id,
              );
              albumsFolderStore.setTempFileLoading(false);
            }, 20000);
            albumsFolderStore.selectedAlbumDetails?.[0]?.photos.push(
              videoObject,
            );
          },
        );
        setFilesForUpload((previousFile) => [...previousFile, fileDetails]);
        URL.revokeObjectURL(videoElement.src);
      };
    }
  };

  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    event.preventDefault();
    const selectedFiles = event.target.files;
    if (selectedFiles !== null) {
      for (const file of selectedFiles) {
        if (selectedFiles !== null) {
          await uploadFile(file);
        }
      }
    }
    event.target.value = null as unknown as string;
  };

  return (
    <>
      <div onClick={handleClick} className="">
        <button className="border text-white rounded-md px-[16px] !py-[7px] flex gap-2 items-center">
          <Icon icon="icon-park-outline:upload-two" className="text-lg" />
          Upload Content
        </button>

        <input
          ref={fileInputRef}
          type="file"
          style={{ display: "none" }}
          onChange={handleFileChange}
          multiple={true}
          accept={ALLOWED_CONTENT_TYPES.join(", ")}
        />
      </div>
      {showProgressBar ? (
        <FileUploadingProgress
          allFiles={filesForUpload}
          onCancelUpload={handleCancelClik}
          setShowProgressBar={setShowProgressBar}
        />
      ) : null}
    </>
  );
});

export default FileUploader;
