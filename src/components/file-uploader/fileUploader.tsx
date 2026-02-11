"use client";
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { v4 as uuid } from "uuid";
import { Icon } from "@iconify/react";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { formatFileSize } from "@/lib/utils";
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
import { FileData, FileDetails, FileDetailsParams } from "@/types/fileUploader";
import { GoogleDrivePicker } from "./googlePicker";
import Uploader from "@/lib/uploader";
import { Asset } from "@/types/asset";
import { useUploadContext } from "@/context/upload.context";
import { Album } from "@/types/album";
import { useToast } from "@/hooks/use-toast";
import { generateVideoThumbnail } from "@/lib/generateVideoThumbnail";
import { generateImageThumbnail } from "@/lib/generateImageThumbnail";
import { useAuthContext } from "@/context/auth.context";
import { usePostHogTracking } from "@/context/posthog.context";
import {
  isAudioMimeType,
  isImageMimeType,
  isVideoMimeType,
  MEDIA_UPLOAD_CONTENT_TYPES,
  MEDIA_UPLOAD_DROPBOX_EXTENSIONS,
} from "@/lib/media-asset";

const MAX_FILE_SIZE = 50 * 1024 * 1024 * 1024;
const MAX_FILE_SIZE_PROVIDER = 2 * 1024 * 1024 * 1024;

interface FileUploaderProps {
  folder: Album;
  onUpload: (asset?: Asset) => void;
  dialogTrigger?: React.ReactNode;
  simpleUploader?: boolean;
  skipDuplicates?: boolean;
  existingFileNames?: string[];
  projectId?: number;
}

const FileUploader = forwardRef<
  {
    uploadFile: (file: File) => Promise<void>;
    handleGoogleDriveUpload: () => Promise<void>;
    handleDropBoxUpload: (files: FileData[]) => Promise<void>;
  },
  FileUploaderProps
>(
  (
    {
      folder,
      onUpload,
      dialogTrigger: CustomDialogTrigger,
      simpleUploader,
      skipDuplicates = false,
      existingFileNames,
      projectId,
    },
    ref,
  ) => {
    const { uploads, addUpload, setUploads } = useUploadContext();
    const [uploadedAsset, setUploadedAsset] = useState<Asset | null>(null);

    const { toast } = useToast();
    const { organizationDetails } = useAuthContext();
    const { trackContentUploaded } = usePostHogTracking();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const existingFileNamesSet = useMemo(() => {
      return new Set(existingFileNames ?? []);
    }, [existingFileNames]);
    const handleClick = () => {
      fileInputRef?.current?.click();
    };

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
        user_id: folder.user_id,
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
        fileMetadata: {
          name: fileName,
          size: fileSizeBytes,
          type: fileType,
          lastModified: new Date().getTime(),
        },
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
        projectId,
      };
    }

    const getSkipDecision = (fileName: string) => {
      if (!fileName) return null;
      const isDuplicateUpload = uploads.some(
        (f) =>
          f.fileMetadata.name == fileName &&
          ![
            FILE_UPLOAD_STATUS.COMPLETED,
            FILE_UPLOAD_STATUS.CANCELLED,
            FILE_UPLOAD_STATUS.SKIPPED,
          ].includes(f.status),
      );
      if (isDuplicateUpload) {
        return {
          shouldSkip: true,
        };
      }
      if (skipDuplicates && existingFileNamesSet.has(fileName)) {
        return {
          shouldSkip: true,
        };
      }
      return null;
    };

    const addSkippedUpload = ({
      fileName,
      fileSizeBytes,
      fileType,
      fileSource,
      isDir = false,
      thumbnailUrl = "",
    }: {
      fileName: string;
      fileSizeBytes: number;
      fileType: string;
      fileSource: FileDetailsParams["fileSource"];
      isDir?: boolean;
      thumbnailUrl?: string;
    }) => {
      const tempId = uuid();
      const fileDetails: FileDetails = {
        id: tempId,
        fileMetadata: {
          name: fileName,
          size: fileSizeBytes,
          type: fileType,
          lastModified: new Date().getTime(),
        },
        progress: 0,
        status: FILE_UPLOAD_STATUS.SKIPPED,
        albumDetails: folder,
        timeLeft: 0,
        errorMessage: "Skipped duplicate upload",
        fileUploadFrom: fileSource,
        uploader: new Uploader({
          file: new File([], fileName),
        }),
        asset: createAsset({
          fileName,
          fileSizeBytes,
          fileType,
          isDir,
          thumbnailUrl,
        }),
        projectId,
      };
      setUploads((prev) => [...prev, fileDetails]);
    };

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
            const fileName = googleDriveFileData.name ?? "unknown";
            const skipDecision = getSkipDecision(fileName);
            if (skipDecision?.shouldSkip) {
              addSkippedUpload({
                fileName,
                fileSizeBytes: googleDriveFileData.sizeBytes ?? 0,
                fileType: googleDriveFileData.mimeType ?? "file",
                fileSource: "Google Drive",
              });
              continue;
            }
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
              file: new File([], fileName),
            });

            const newFileDetails = createPlaceholderFileDetails({
              tempId,
              fileName,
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
                fileName,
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

              const thumbnailUrl = await getThumbnailForFile(downloadedFile);

              await uploadFileAndTrackProgress(
                downloadedFile,
                thumbnailUrl,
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
        fileMetadata: {
          name: file.name,
          size: file.size,
          type: file.type,
          lastModified: file.lastModified,
        },
        progress: 0,
        status,
        albumDetails: folder,
        timeLeft: 0,
        errorMessage,
        uploader: new Uploader({
          file,
        }),
        asset,
        projectId,
      };

      const onAddedUploadFinished = (addedAsset: Asset) => {
        setUploadedAsset(() => ({ ...addedAsset }));
      };

      await addUpload(
        fileDetails,
        {
          /**
           * Invoked by fileDetail's `Upload.onFinshined` callback at UploadProvider.
           * @remarks `finishedFileDetail.asset` is already updated to FILE_SAVED and ingest_key
           * @param finishedFileDetail Finished file details from upload provider.
           */
          onFinished: () => {
            onAddedUploadFinished(fileDetails.asset);
          },
        },
        existingFileDetails,
      );
    };

    const getThumbnailForFile = useCallback(
      async (file: File, fallbackThumbnailUrl = ""): Promise<string> => {
        const mimeType = file.type?.toLowerCase() ?? "";
        if (isVideoMimeType(mimeType)) {
          try {
            return await generateVideoThumbnail(file, 1);
          } catch (error) {
            console.error("Error generating video thumbnail:", error);
            return fallbackThumbnailUrl;
          }
        }
        if (isImageMimeType(mimeType)) {
          try {
            return await generateImageThumbnail(file);
          } catch (error) {
            console.error("Error generating image thumbnail:", error);
            return fallbackThumbnailUrl;
          }
        }
        if (isAudioMimeType(mimeType)) {
          return fallbackThumbnailUrl;
        }
        return fallbackThumbnailUrl;
      },
      [],
    );

    useEffect(() => {
      if (uploadedAsset) {
        trackContentUploaded(
          uploadedAsset.filename,
          uploadedAsset.file_type,
          uploadedAsset.file_size_bytes,
          projectId,
        );
        onUpload(uploadedAsset);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uploadedAsset]);

    const uploadFile = async (file: File) => {
      const skipDecision = getSkipDecision(file.name);
      if (skipDecision?.shouldSkip) {
        addSkippedUpload({
          fileName: file.name,
          fileSizeBytes: file.size,
          fileType: file.type,
          fileSource: "Local",
        });
        return;
      }
      let status: FILE_UPLOAD_STATUS = FILE_UPLOAD_STATUS.SCHEDULED;
      let errorMessage: string = "";
      if (file.size > MAX_FILE_SIZE) {
        status = FILE_UPLOAD_STATUS.FAILED;
        errorMessage = `File size cannot be greater than ${formatFileSize(MAX_FILE_SIZE)}`;
      }
      const thumbnailUrl = await getThumbnailForFile(file);
      await uploadFileAndTrackProgress(
        file,
        thumbnailUrl,
        status,
        errorMessage,
      );
    };

    const handleFileChange = async (
      event: React.ChangeEvent<HTMLInputElement>,
    ) => {
      event.preventDefault();
      const selectedFiles = event.target.files;
      const filePromises: Promise<void>[] = [];
      for (const file of selectedFiles ?? []) {
        filePromises.push(uploadFile(file));
      }
      await Promise.all(filePromises);
      event.target.value = null as unknown as string;
    };

    const handleDropBoxUpload = async (files: FileData[]) => {
      if (!files || files.length === 0) return;

      for (const dropboxFileData of files) {
        const fileName = dropboxFileData.name;
        const skipDecision = getSkipDecision(fileName);
        if (skipDecision?.shouldSkip) {
          addSkippedUpload({
            fileName,
            fileSizeBytes: dropboxFileData.bytes,
            fileType: dropboxFileData.isDir ? "directory" : "file",
            fileSource: "Dropbox",
            isDir: dropboxFileData.isDir,
            thumbnailUrl: dropboxFileData.thumbnailLink,
          });
          continue;
        }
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
          file: new File([], fileName),
        });

        const newFileDetails = createPlaceholderFileDetails({
          tempId,
          fileName,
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
                prevFiles.map((f) =>
                  f.id === tempId ? { ...f, progress } : f,
                ),
              );
            },
          );

          const thumbnailUrl = await getThumbnailForFile(
            downloadedFile,
            dropboxFileData.thumbnailLink,
          );

          await uploadFileAndTrackProgress(
            downloadedFile,
            thumbnailUrl,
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

      const blob = new Blob(chunks as BlobPart[], {
        type: response.headers.get("Content-Type") ?? "",
      });
      return new File([blob], fileName, { type: blob.type });
    };

    useImperativeHandle(ref, () => ({
      uploadFile,
      handleGoogleDriveUpload,
      handleDropBoxUpload,
    }));

    return (
      <div className="">
        <div className="flex gap-2">
          {simpleUploader ? (
            <Button
              variant="outline"
              className="text-white border border-neutral-600 hover:bg-neutral-700"
              onClick={handleClick}
            >
              <Icon icon="icon-park-outline:upload-two" className="size-4" />
              Upload Content
            </Button>
          ) : (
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
                      cancel={() =>
                        console.log("Picker closed without selection")
                      }
                      multiselect={true}
                      extensions={[...MEDIA_UPLOAD_DROPBOX_EXTENSIONS]}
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
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          style={{ display: "none" }}
          onChange={handleFileChange}
          multiple={true}
          accept={MEDIA_UPLOAD_CONTENT_TYPES.join(", ")}
        />
      </div>
    );
  },
);

FileUploader.displayName = "FileUploader";
export default FileUploader;
