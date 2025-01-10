"use client";
import React, { useRef, useState } from "react";
import { cancelUpload, completeUpload, getPresignedURL } from "@/lib/s3Utils";
import { v4 as uuid } from "uuid";
import { Icon } from "@iconify/react/dist/iconify.js";
import FileUploadingProgress from "../file-uploading-progress/fileUploadingProgress";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { useSession, useUser } from "@clerk/nextjs";
import { formatFileSize, getLastActiveOrganizationDetails } from "@/lib/utils";
import { observer } from "mobx-react-lite";
import DropboxChooser from "react-dropbox-chooser";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  NEXT_PUBLIC_DEVELOPER_KEY,
  NEXT_PUBLIC_DROPBOX_APP_KEY,
  NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID,
} from "@/app/api/config/config";
import {
  FileData,
  fileDetails,
  presignedUrlResponse,
} from "@/types/fileUploder";
import { GoogleDrivePicker } from "./googlePicker";

const MAX_FILE_SIZE = 5 * 1024 * 1024 * 1024;
const MIN_FILE_DURATION_SECONDS = 4; // 4 Seconds
const MAX_FILE_DURATION_SECONDS = 2 * 60 * 60; // 2 Hours
// const FILE_MULTIPART_SIZE = 5 * 1024 * 1024 * 1024; // 5GB
const FILE_MULTIPART_SIZE = 10 * 1024 * 1024; // 10MB for testing pipeline chunks

const ALLOWED_CONTENT_TYPES = [
  "video/mp4",
  "video/x-msvideo",
  "video/quicktime",
  "video/mpeg",
  "video/webm",
  "video/ogg",
  "video/x-matroska",
  "video/mov",
  "video/heic",
  "video/hevc",
];
const abortControllers: { [key: string]: AbortController } = {};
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
  
  const handleGoogleDriveUpload = async () => {
    const picker = new GoogleDrivePicker(
      NEXT_PUBLIC_DEVELOPER_KEY!,
      NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID!
    );

    try {
      await picker.loadGoogleApis();
      await picker.authenticate();

      picker.createPicker(async (pickedFiles, accessToken) => {
        if (!pickedFiles || pickedFiles.length === 0) return;
  
        setShowProgressBar(true);
  
        for (const googleDriveFileData of pickedFiles) {
          const tempId = uuid();
  
          const newFileDetails: fileDetails = {
            id: tempId,
            file: new File([], googleDriveFileData.name ?? ""),
            progress: 0,
            status: FILE_UPLOAD_STATUS.FETCHING,
            albumDetails: albumsFolderStore.selectedAlbumDetails?.[0],
            timeLeft: 0,
            errorMessage: "",
            uploadId: "",
            key: "",
            fileUploadFrom: "Google Drive",
          };
          setFilesForUpload((prev) => [...prev, newFileDetails]);
          const abortController = new AbortController();
          const signal = abortController.signal;
          abortControllers[tempId] = abortController;
  
          try {
            const response = await fetch(
              `https://www.googleapis.com/drive/v3/files/${googleDriveFileData.id}?alt=media`,
              {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                },
                signal,
              },
            );

            if (!response.ok) throw new Error(`Failed to fetch file: ${response.statusText}`);
            if (!response.body) throw new Error("No response body from Google Drive link");
  
            const contentLength = parseInt(response.headers.get("Content-Length") ?? "0", 10);
            const reader = response.body.getReader();
            let receivedLength = 0;
            const chunks: Uint8Array[] = [];
  
            while (true) {
              const { done, value } = await reader.read();
              if (done) break;
  
              if (value) {
                chunks.push(value);
                receivedLength += value.length;
  
                const fetchProgress = contentLength
                  ? (receivedLength / contentLength) * 100
                  : 0;
  
                setFilesForUpload((prevFiles) =>
                  prevFiles.map((f) =>
                    f.id === tempId
                      ? { ...f, progress: fetchProgress }
                      : f
                  )
                );
              }
            }
  
            const blob = new Blob(chunks, { type: response.headers.get("Content-Type") || "" });
            const downloadedFile = new File([blob], googleDriveFileData.name ?? "", { type: blob.type });
  
            await uploadFile(downloadedFile);
          } catch (error) {
            console.error(`Error downloading or uploading file ${googleDriveFileData.name}:`, error);
  
            setFilesForUpload((prevFiles) =>
              prevFiles.map((f) =>
                f.id === tempId
                  ? { ...f, status: FILE_UPLOAD_STATUS.FAILED }
                  : f
              )
            );
          }
        }
      })
    } catch (error) {
      console.error("Error using Google Drive Picker:", error);
    }
  };

  const handleCancelClik = async (fileDetails: fileDetails) => {
    const abortController = abortControllers[fileDetails.id];

    if (abortController) {
      abortController.abort();
      delete abortControllers[fileDetails.id];
      await cancelUpload(
        fileDetails.key as string,
        fileDetails.uploadId as string,
      );
      setFilesForUpload(
        filesForUpload.map((file: fileDetails) => {
          if (file.id === fileDetails.id) {
            file.status = FILE_UPLOAD_STATUS.CANCELLED;
            return file;
          }
          return file;
        }),
      );
    }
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
    presignedUrlResponse: presignedUrlResponse,
  ) => {
    setShowProgressBar(true);
    // Constants and state initialization
    const partSize = FILE_MULTIPART_SIZE; // 8MB
    const parts: { PartNumber: number; ETag: string }[] = [];
    const uploadedBytesMap: { [key: number]: number } = {};
    const startTime = Date.now();
    const abortController = new AbortController();
    const signal = abortController.signal;
    abortControllers[fileDetails.id] = abortController;

    const uploadChunk = (partNumber: number, url: string) => {
      const start = (partNumber - 1) * partSize;
      const end = Math.min(start + partSize, fileDetails.file.size);
      const chunk = fileDetails.file.slice(start, end);

      return new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("PUT", url, true);
        xhr.setRequestHeader("Content-Type", fileDetails.file.type);
        const abortHandler = () => {
          xhr.abort();
          reject("Upload cancelled");
        };

        signal.addEventListener("abort", abortHandler);
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            uploadedBytesMap[partNumber] = event.loaded;

            const totalUploaded = Object.values(uploadedBytesMap).reduce(
              (acc, curr) => acc + curr,
              0,
            );
            const overallProgress =
              (totalUploaded / fileDetails.file.size) * 100;
            const elapsedTime = (Date.now() - startTime) / 1000;
            const averageSpeed = totalUploaded / elapsedTime;
            const remainingBytes = fileDetails.file.size - totalUploaded;
            const timeLeft = remainingBytes / averageSpeed;

            const status: FILE_UPLOAD_STATUS =
              overallProgress.toFixed(2) === "100"
                ? FILE_UPLOAD_STATUS.COMPLETED
                : FILE_UPLOAD_STATUS.IN_PROGRESS;
            if (overallProgress.toFixed(2) === "100") {
              signal.removeEventListener("abort", abortHandler);
            }
            setFilesForUpload((prevFiles) =>
              prevFiles.map((previousDetails) =>
                previousDetails.id === fileDetails.id
                  ? {
                      ...previousDetails,
                      progress: overallProgress,
                      status,
                      timeLeft,
                    }
                  : previousDetails,
              ),
            );
          }
        };

        xhr.onload = () => {
          if (xhr.status === 200) {
            const eTag = xhr.getResponseHeader("ETag");
            if (eTag) {
              parts.push({ PartNumber: partNumber, ETag: eTag });
              signal.removeEventListener("abort", abortHandler);
              resolve();
            } else {
              signal.removeEventListener("abort", abortHandler);
              reject(new Error("ETag missing in response"));
            }
          } else {
            signal.removeEventListener("abort", abortHandler);
            setFilesForUpload((prevFiles) =>
              prevFiles.map((previousDetails) =>
                previousDetails.id === fileDetails.id
                  ? { ...previousDetails, status: FILE_UPLOAD_STATUS.FAILED }
                  : previousDetails,
              ),
            );
          }
        };

        xhr.send(chunk);
      });
    };

    await Promise.all(
      presignedUrlResponse.urls.map(({ partNumber, url }) =>
        uploadChunk(partNumber, url),
      ),
    );
    await completeMultipartUpload(
      parts.sort((a, b) => a.PartNumber - b.PartNumber),
      fileDetails.uploadId as string,
      presignedUrlResponse.key,
    );
    setFilesForUpload((prevFiles) =>
      prevFiles.map((previousDetails) =>
        previousDetails.id === fileDetails.id
          ? { ...previousDetails, status: FILE_UPLOAD_STATUS.COMPLETED }
          : previousDetails,
      ),
    );
  };
  const completeMultipartUpload = async (
    parts: { PartNumber: number; ETag: string }[],
    uploadId: string,
    key: string,
  ) => {
    await completeUpload(key, uploadId, parts);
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
        const thumbnail = await extractThumbnail(file);
        const getAccessToken = await fetch("/api/get-token");
        if (!getAccessToken) return;
        await getPresignedURL(
          file,
          user?.id ?? "",
          userOrganizationId as string,
          async (response: presignedUrlResponse) => {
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
              uploadId: response.uploadId,
              key: response.key,
            };
            setFilesForUpload((previousFiles) => {
              const filteredFiles = previousFiles.filter(file => 
                !(file.status === FILE_UPLOAD_STATUS.FETCHING && file.progress === 100)
              );
              
              return [...filteredFiles, fileDetails];
            });

            await uploadFileAndTrackProgress({ ...fileDetails }, response);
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

  const handleDropBoxUpload = async (files: FileData[]) => {
    if (!files || files.length === 0) return;
  
    setShowProgressBar(true);
  
    for (const dropboxFileData of files) {
      const tempId = uuid();
  
      const newFileDetails: fileDetails = {
        id: tempId,
        file: new File([], dropboxFileData.name),
        progress: 0,
        status: FILE_UPLOAD_STATUS.FETCHING,
        albumDetails: albumsFolderStore.selectedAlbumDetails?.[0],
        timeLeft: 0,
        errorMessage: "",
        uploadId: "",
        key: "",
        fileUploadFrom: "Dropbox",
      };
      setFilesForUpload((prev) => [...prev, newFileDetails]);
  
      try {
        const downloadLink = dropboxFileData.link.includes("?dl=1")
          ? dropboxFileData.link
          : dropboxFileData.link.includes("?")
          ? `${dropboxFileData.link}&dl=1`
          : `${dropboxFileData.link}?dl=1`;
          const abortController = new AbortController();
          const signal = abortController.signal;
          abortControllers[tempId] = abortController;
        const response = await fetch(downloadLink, { signal });
        if (!response.ok) throw new Error(`Failed to fetch file: ${response.statusText}`);
        if (!response.body) throw new Error("No response body from Dropbox link");
  
        const contentLength = parseInt(response.headers.get("Content-Length") ?? "0", 10);
        const reader = response.body.getReader();
        let receivedLength = 0;
        const chunks: Uint8Array[] = [];
  
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
  
          if (value) {
            chunks.push(value);
            receivedLength += value.length;
  
            const fetchProgress = contentLength
              ? (receivedLength / contentLength) * 100
              : 0;
  
            setFilesForUpload((prevFiles) =>
              prevFiles.map((f) =>
                f.id === tempId
                  ? { ...f, progress: fetchProgress }
                  : f
              )
            );
          }
        }
  
        const blob = new Blob(chunks, { type: response.headers.get("Content-Type") || "" });
        const downloadedFile = new File([blob], dropboxFileData.name, { type: blob.type });

        
        await uploadFile(downloadedFile);
  
      } catch (error) {
        console.error(`Error downloading or uploading file ${dropboxFileData.name}:`, error);
  
        setFilesForUpload((prevFiles) =>
          prevFiles.map((f) =>
            f.id === tempId
              ? { ...f, status: FILE_UPLOAD_STATUS.FAILED }
              : f
          )
        );
      }
    }
  };

  return (
    <>
      <div className="">
        <div className="flex gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="text-white">
                <Icon icon="icon-park-outline:upload-two" />
                <span className="hidden md:block"> Upload Content</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm md:max-w-[351px] text-white space-y-4 bg-black">
              <DialogHeader className="flex-row justify-between items-center">
                <DialogTitle>Upload</DialogTitle>
                <DialogClose asChild>
                  <Icon
                    icon="material-symbols:close"
                    className="text-2xl cursor-pointer"
                  />
                </DialogClose>
              </DialogHeader>
              <DialogClose asChild>
                <Button
                  className="border text-white rounded-md px-[16px] !py-[7px] flex gap-2 items-center"
                  onClick={handleClick}
                  type="button"
                >
                  <Icon icon="mynaui:file" className="text-lg" />
                  Browse from files
                </Button>
              </DialogClose>
              <div className="flex items-center gap-2 w-full">
                <div className="flex-1 h-px !bg-white"></div>
                <div className="text-[#52525B]">or</div>
                <div className="flex-1 h-px !bg-white"></div>
              </div>
              <DialogClose asChild>
                <Button
                  className="border text-white rounded-md px-[16px] !py-[7px] flex gap-2 items-center"
                  onClick={handleGoogleDriveUpload}
                >
                  <Icon icon="logos:google-drive" className="text-lg" />
                  Continue with Google
                </Button>
              </DialogClose>
              <DialogClose asChild>
                <Button className="border text-white rounded-md px-[16px] !py-[7px] flex gap-2 items-center">
                  <DropboxChooser
                    appKey={NEXT_PUBLIC_DROPBOX_APP_KEY}
                    success={handleDropBoxUpload}
                    linkType="direct"
                    cancel={() =>
                      console.log("Picker closed without selection")
                    }
                    multiselect={true}
                    extensions={[".mp4", ".mov", ".avi"]}
                  >
                    <div className="flex gap-2">
                      <Icon icon="logos:dropbox" className="text-lg" />
                      Upload with Dropbox
                    </div>
                  </DropboxChooser>
                </Button>
              </DialogClose>
            </DialogContent>
          </Dialog>
        </div>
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
