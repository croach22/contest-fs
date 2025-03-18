"use client";
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { v4 as uuid } from "uuid";
import { Icon } from "@iconify/react";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { useSession } from "@clerk/nextjs";
import { formatFileSize, getLastActiveOrganizationDetails } from "@/lib/utils";
import DropboxChooser from "react-dropbox-chooser";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  NEXT_PUBLIC_DEVELOPER_KEY,
  NEXT_PUBLIC_DROPBOX_APP_KEY,
  NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID,
} from "@/app/api/config/config";
import { FileData, FileDetails, FileDetailsParams } from "@/types/fileUploder";
import { GoogleDrivePicker } from "./googlePicker";
import Uploader from "@/lib/uploader";
import { Asset } from "@/types/asset";
import { useStore } from "@/context/StoreContext";
import { useUploadContext } from "@/context/upload.context";
import { Album } from "@/types/album";
import { useToast } from "@/hooks/use-toast";

const MAX_FILE_SIZE = 50 * 1024 * 1024 * 1024;
const MAX_FILE_SIZE_PROVIDER = 2 * 1024 * 1024 * 1024;
const MIN_FILE_DURATION_SECONDS = 4; // 4 Seconds
const MAX_FILE_DURATION_SECONDS = 2 * 60 * 60; // 2 Hours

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

interface FileUploaderProps {
  folder: Album;
  onUpload: (asset?: Asset) => void;
  dialogTrigger?: React.ReactNode;
}

const FileUploader = forwardRef<
  { uploadFile: (file: File) => Promise<void> },
  FileUploaderProps
>(({ folder, onUpload, dialogTrigger: CustomDialogTrigger }, ref) => {
  const { uploads, addUpload, setUploads } = useUploadContext();
  const [uploadedAsset, setUploadedAsset] = useState<Asset | null>(null);
  const [uploadState, setUploadState] = useState<{
    asset?: Asset;
    hasAsset: boolean;
    status: "idle" | "uploading" | "success" | "error";
    errorMessage?: string;
  }>({
    hasAsset: false,
    status: "idle",
  });

  const { session } = useSession();
  const { toast } = useToast();
  const organizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleClick = () => {
    fileInputRef?.current?.click();
  };

  const { UserStore } = useStore();

  function createAsset({
    fileName,
    fileSizeBytes,
    fileType,
    isDir,
    thumbnailUrl,
  }: {
    fileName: string;
    fileSizeBytes: number;
    fileType: string;
    isDir: boolean;
    thumbnailUrl: string;
  }): Asset {
    return {
      album_id: folder.id,
      capture_time: null,
      created_time: new Date().toISOString(),
      display_name: fileName,
      exif: {},
      file_size_bytes: fileSizeBytes,
      file_type: isDir ? "directory" : fileType,
      filename: fileName,
      id: Math.floor(Math.random() * 1000000),
      ingest_key: "",
      organization_id: organizationDetails?.id ?? "",
      twelve_labs_id: "",
      upload_status: "PENDING",
      user_id: UserStore.user?.id ?? 0,
      variants: {
        p1080: {
          thumbnail_url: thumbnailUrl,
          s3_uri: "",
          video_url: "",
        },
      },
      video_duration_ms: 0,
    };
  }

  function createPlaceholderFileDetails({
    tempId,
    fileName,
    fileSizeBytes,
    fileType,
    fileSource,
    isDir = false,
    thumbnailUrl = "",
    newUploader,
  }: FileDetailsParams): FileDetails {
    return {
      id: tempId,
      file: new File([], fileName),
      progress: 0,
      status: FILE_UPLOAD_STATUS.FETCHING,
      albumDetails: folder,
      timeLeft: 0,
      errorMessage: "",
      fileUploadFrom: fileSource,
      uploader: newUploader,
      asset: createAsset({
        fileName,
        fileSizeBytes,
        fileType,
        isDir,
        thumbnailUrl,
      }),
    };
  }

  const handleGoogleDriveUpload = async () => {
    const picker = new GoogleDrivePicker(
      NEXT_PUBLIC_DEVELOPER_KEY!,
      NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID!,
    );

    try {
      await picker.loadGoogleApis();
      await picker.authenticate();

      picker.createPicker(async (pickedFiles, accessToken) => {
        if (!pickedFiles || pickedFiles.length === 0) return;

        for (const googleDriveFileData of pickedFiles) {
          // BEFORE creating the placeholder or downloading, check file size:
          if (
            googleDriveFileData.sizeBytes &&
            googleDriveFileData.sizeBytes > MAX_FILE_SIZE_PROVIDER
          ) {
            toast({
              variant: "destructive",
              title: "Download Error",
              description: `File ${googleDriveFileData.name} is too large to upload`,
            });
            continue; // Skip to next file
          }

          const tempId = uuid();
          const newUploader = new Uploader({
            file: new File([], googleDriveFileData.name ?? "unknown"),
          });

          const newFileDetails = createPlaceholderFileDetails({
            tempId,
            fileName: googleDriveFileData.name ?? "unknown",
            fileSizeBytes: googleDriveFileData.sizeBytes ?? 0,
            fileType: googleDriveFileData.mimeType ?? "file",
            fileSource: "Google Drive",
            newUploader,
          });

          setUploads((prev) => [...prev, newFileDetails]);

          try {
            // Download file from Google Drive
            const fileUrl = `https://www.googleapis.com/drive/v3/files/${googleDriveFileData.id}?alt=media`;
            const downloadedFile = await downloadFileAsStream(
              fileUrl,
              googleDriveFileData.name ?? "",
              {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                },
              },
              (progress) => {
                setUploads((prevFiles) =>
                  prevFiles.map((f) =>
                    f.id === tempId ? { ...f, progress } : f,
                  ),
                );
              },
            );

            await uploadFileAndTrackProgress(
              downloadedFile,
              "",
              FILE_UPLOAD_STATUS.SCHEDULED,
              "",
              newFileDetails,
            );
          } catch (error) {
            console.error(
              `Error downloading or uploading file ${googleDriveFileData.name}:`,
              error,
            );
            setUploads((prevFiles) =>
              prevFiles.map((f) =>
                f.id === tempId
                  ? { ...f, status: FILE_UPLOAD_STATUS.FAILED }
                  : f,
              ),
            );
          }
        }
      });
    } catch (error) {
      console.error("Error using Google Drive Picker:", error);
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

      videoElement.src = URL.createObjectURL(videoFile);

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
    file: File,
    thumbnail: string,
    status: FILE_UPLOAD_STATUS,
    errorMessage: string,
    existingFileDetails?: FileDetails,
  ) => {
    const asset: Asset = createAsset({
      fileName: file.name,
      fileSizeBytes: file.size,
      fileType: file.type,
      isDir: false,
      thumbnailUrl: thumbnail,
    });

    const fileDetails: FileDetails = {
      id: uuid(),
      file,
      progress: 0,
      status,
      albumDetails: folder,
      timeLeft: 0,
      errorMessage,
      uploader: new Uploader({
        file,
      }),
      asset,
    };

    /**
     * Upload Context will invoke this callback after file.status=COMPLETE.
     * The updated `uploadedAsset` trigger the effect that is responsible
     * for calling the `onUpdated` callback.
     * onUpdated is provided by a consumer like `ProjectMediaPage` and allow
     * refreshing the folder/album.
     * The refreshed album will continue with the process.
     * @param {Asset} addedAsset The asset with `FILE_SAVED` and ingest_key.
     */
    const onAddedUploadFinished = (addedAsset: Asset) => {
      console.info(`[FileUploader] onAddedUploadFinished: ${addedAsset}`, {
        addedAsset,
        uploadState,
      });

      // uploads already updated in Upload Provider

      setUploadedAsset((prev) => {
        if (prev === null) {
          return { ...addedAsset };
        }
        return prev;
      });
      setUploadState((prev) => {
        return prev.status !== "success" && prev.status !== "error"
          ? {
              asset: addedAsset,
              hasAsset: true,
              status: "success",
            }
          : prev;
      });
    };

    await addUpload(
      fileDetails,
      {
        /**
         * Invoked by fileDetail's `Upload.onFinshined` callback at UploadProvider.
         * @remarks `finishedFileDetail.asset` is already updated to FILE_SAVED and ingest_key
         * @param finishedFileDetail Finished file details from upload provider.
         */
        onFinished: (finishedFileDetail?: FileDetails) => {
          console.info(
            `[FileUploader] fileDetail.onFinished: fileDetails.id=${finishedFileDetail?.id}`,
            finishedFileDetail,
          );
          onAddedUploadFinished(finishedFileDetail!.asset!);
        },
        onError: (error: unknown) => {
          console.error(
            "[FileUploader] Added Asset: Error uploading file:",
            error,
          );
          setUploadState({
            hasAsset: false,
            status: "error",
            errorMessage:
              typeof error === "object" && error !== null && "message" in error
                ? String(error.message)
                : "Error uploading file",
          });
        },
        onProgress: (
          fileDetails?: FileDetails,
          percentage?: number,
          timeLeft?: number,
        ) => {
          setUploadState({
            status: "uploading",
            asset: fileDetails?.asset,
            hasAsset: !!fileDetails?.asset,
          });
          console.log("[FileUploader] upload.onProgress:", {
            fileDetails,
            percentage,
            timeLeft,
          });
        },
      },
      existingFileDetails,
    );
  };

  useEffect(() => {
    console.info(`[FileUploader] useEffect:uploadState`, { uploadState });
    if (uploadState.status === "success" && uploadState.hasAsset) {
      // onUpload(uploadState.asset);
    }
  }, [
    uploadState.status,
    uploadState.hasAsset,
    uploadState.asset,
    uploadState,
    onUpload,
  ]);

  useEffect(() => {
    console.info(`[FileUploader] useEffect: uploaded asset change`, {
      uploadedAsset,
    });
    if (uploadedAsset) onUpload(uploadedAsset);
  }, [uploadedAsset]);

  const uploadFile = async (file: File) => {
    const isDuplicate = uploads.some(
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

        await uploadFileAndTrackProgress(file, thumbnail, status, errorMessage);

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
        await uploadFile(file);
      }
    }
    event.target.value = null as unknown as string;
  };

  const handleDropBoxUpload = async (files: FileData[]) => {
    if (!files || files.length === 0) return;

    for (const dropboxFileData of files) {
      const tempId = uuid();

      if (
        dropboxFileData.bytes &&
        dropboxFileData.bytes > MAX_FILE_SIZE_PROVIDER
      ) {
        toast({
          variant: "destructive",
          title: "Download Error",
          description: `File ${dropboxFileData.name} is too large to upload`,
        });
        continue; // Skip to next file
      }

      const newUploader = new Uploader({
        file: new File([], dropboxFileData.name),
      });

      const newFileDetails = createPlaceholderFileDetails({
        tempId,
        fileName: dropboxFileData.name,
        fileSizeBytes: dropboxFileData.bytes,
        fileType: dropboxFileData.isDir ? "directory" : "file",
        fileSource: "Dropbox",
        isDir: dropboxFileData.isDir,
        thumbnailUrl: dropboxFileData.thumbnailLink,
        newUploader,
      });
      setUploads((prev) => [...prev, newFileDetails]);

      try {
        const downloadLink = dropboxFileData.link.includes("?dl=1")
          ? dropboxFileData.link
          : dropboxFileData.link.includes("?")
            ? `${dropboxFileData.link}&dl=1`
            : `${dropboxFileData.link}?dl=1`;

        const downloadedFile = await downloadFileAsStream(
          downloadLink,
          dropboxFileData.name,
          {},
          (progress) => {
            setUploads((prevFiles) =>
              prevFiles.map((f) => (f.id === tempId ? { ...f, progress } : f)),
            );
          },
        );

        await uploadFileAndTrackProgress(
          downloadedFile,
          dropboxFileData.thumbnailLink,
          FILE_UPLOAD_STATUS.SCHEDULED,
          "",
          newFileDetails,
        );
      } catch (error) {
        console.error(
          `Error downloading or uploading file ${dropboxFileData.name}:`,
          error,
        );

        setUploads((prevFiles) =>
          prevFiles.map((f) =>
            f.id === tempId ? { ...f, status: FILE_UPLOAD_STATUS.FAILED } : f,
          ),
        );
      }
    }
  };

  const downloadFileAsStream = async (
    url: string,
    fileName: string,
    fetchOptions: RequestInit = {},
    onProgress?: (percent: number) => void,
  ): Promise<File> => {
    const response = await fetch(url, fetchOptions);

    if (!response.ok) {
      throw new Error(`Failed to fetch file: ${response.statusText}`);
    }
    if (!response.body) {
      throw new Error(`No response body from ${url}`);
    }

    const contentLength = parseInt(
      response.headers.get("Content-Length") ?? "0",
      10,
    );
    const reader = response.body.getReader();

    let receivedLength = 0;
    const chunks: Uint8Array[] = [];

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      if (value) {
        chunks.push(value);
        receivedLength += value.length;

        if (contentLength && onProgress) {
          const percent = (receivedLength / contentLength) * 100;
          onProgress(percent);
        }
      }
    }

    const blob = new Blob(chunks, {
      type: response.headers.get("Content-Type") ?? "",
    });
    return new File([blob], fileName, { type: blob.type });
  };

  useImperativeHandle(ref, () => ({
    uploadFile,
  }));

  return (
    <div className="">
      <div className="flex gap-2">
        <Dialog>
          <DialogTrigger asChild>
            {CustomDialogTrigger || (
              <Button variant="outline" className="text-white">
                <Icon icon="icon-park-outline:upload-two" />
                <span className="hidden md:block">Upload Content</span>
              </Button>
            )}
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
                  cancel={() => console.log("Picker closed without selection")}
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
  );
});

FileUploader.displayName = "FileUploader";
export default FileUploader;
