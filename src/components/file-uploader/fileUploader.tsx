"use client";
import React, { useEffect, useRef, useState } from "react";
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
  FileDetails,
} from "@/types/fileUploder";
import { GoogleDrivePicker } from "./googlePicker";
import Uploader from '@/lib/uploader';
import { Asset } from '@/types/asset';
import { useStore } from '@/context/StoreContext';

const MAX_FILE_SIZE = 50 * 1024 * 1024 * 1024;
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
const FileUploader: React.FC = observer(() => {
  const { session } = useSession();
  const organizationDetails = getLastActiveOrganizationDetails(
    session?.user.organizationMemberships,
    session?.lastActiveOrganizationId,
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showProgressBar, setShowProgressBar] = useState<boolean>(false);
  const handleClick = () => {
    fileInputRef?.current?.click();
  };

  const [filesForUpload, setFilesForUpload] = useState<FileDetails[]>([]);
  const { user } = useUser();
  const { UserStore } = useStore();
  const abortControllers: { [key: string]: AbortController } = {};

  const refreshTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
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
  
          const newUploader = new Uploader({
            file: new File([], googleDriveFileData.name ?? "unknown"),
          });
          
          const newFileDetails: FileDetails = {
            id: tempId,
            file: new File([], googleDriveFileData.name ?? "unknown"),
            progress: 0,
            status: FILE_UPLOAD_STATUS.FETCHING,
            albumDetails: albumsFolderStore.selectedAlbumDetails?.[0],
            timeLeft: 0,
            errorMessage: "",
            fileUploadFrom: "Google Drive",
            uploader: newUploader,
            asset: {
              album_id: albumsFolderStore.selectedAlbumDetails?.[0]?.id ?? 0,
              capture_time: null,
              created_time: new Date().toISOString(),
              display_name: "",
              exif: {},
              file_size_bytes: googleDriveFileData.sizeBytes ?? 0,
              file_type: googleDriveFileData.mimeType ?? "file",
              filename: googleDriveFileData.name ?? "unknown",
              id: Math.floor(Math.random() * 1000000),
              ingest_key: '',
              organization_id: organizationDetails?.id ?? "",
              twelve_labs_id: '',
              upload_status: "PENDING",
              user_id: UserStore.user?.id ?? 0,
              variants: {
                p1080: {
                  thumbnail_url:'',
                  s3_uri: "",
                  video_url: "",
                },
              },
              video_duration_ms: 0,
            },
          };
          setFilesForUpload((prev) => [...prev, newFileDetails]);
          const abortController = new AbortController();
          abortControllers[tempId] = abortController;
  
          try {
            const fileUrl = `https://www.googleapis.com/drive/v3/files/${googleDriveFileData.id}?alt=media`;

            const downloadedFile = await downloadFileAsStream(
              fileUrl,
              googleDriveFileData.name ?? "",
              {
                headers: {
                  Authorization: `Bearer ${accessToken}`,
                },
                signal: abortController.signal,
              },
              (progress) => {
                setFilesForUpload((prevFiles) =>
                  prevFiles.map((f) =>
                    f.id === tempId ? { ...f, progress } : f
                  )
                );
              }
            );
            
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

  const handleCancelClik = async (fileDetails: FileDetails) => {
      fileDetails.uploader.cancel();
      setFilesForUpload(
        filesForUpload.map((file: FileDetails) => {
          if (file.id === fileDetails.id) {
            file.status = FILE_UPLOAD_STATUS.CANCELLED;
            return file;
          }
          return file;
        }),
      );
      removeLoadingPhoto(fileDetails);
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
    file: File,
    thumbnail: string,
    status: FILE_UPLOAD_STATUS,
    errorMessage: string,
  ) => {

    const album = albumsFolderStore.selectedAlbumId !== null
    ? albumsFolderStore.selectedAlbumDetails.find(
        (album: { id: number | null }) =>
          album.id === albumsFolderStore.selectedAlbumId,
      )
    : albumsFolderStore.albums[0];

    const videoObject: Asset = {
      album_id: album.id,
      capture_time: null,
      created_time: new Date().toISOString(),
      display_name: "",
      exif: {},
      file_size_bytes: file.size,
      file_type: file.type,
      filename: file.name,
      id: Math.floor(Math.random() * 1000000),
      ingest_key: '',
      organization_id: organizationDetails?.id ?? "",
      twelve_labs_id: '',
      upload_status: "PENDING",
      user_id: UserStore.user?.id ?? 0,
      variants: {
        p1080: {
          thumbnail_url: thumbnail,
          s3_uri: "",
          video_url: "",
        },
      },
      video_duration_ms: 0,
    };

    const fileDetails: FileDetails = {
      id: uuid(),
      file,
      progress: 0,
      status,
      albumDetails: album,
      timeLeft: 0,
      errorMessage,
      uploader: new Uploader({
        file,
      }),
      asset: videoObject,
    };
    
    setShowProgressBar(true);

    fileDetails.uploader.onProgress(({ percentage, timeLeft }) => {
      setFilesForUpload((prevFiles) =>
        prevFiles.map((previousDetails) =>
          previousDetails.id === fileDetails.id
            ? { ...previousDetails, progress: percentage, status: FILE_UPLOAD_STATUS.IN_PROGRESS, timeLeft }
            : previousDetails,
        ),
      );
    });

    fileDetails.uploader.onError(() => {
      setFilesForUpload((prevFiles) =>
        prevFiles.map((previousDetails) =>
          previousDetails.id === fileDetails.id
            ? { ...previousDetails, status: FILE_UPLOAD_STATUS.FAILED }
            : previousDetails,
        ),
      );
      removeLoadingPhoto(fileDetails);
    });

    fileDetails.uploader.onFinished(() => {
      setFilesForUpload((prevFiles) =>
        prevFiles.map((previousDetails) =>
          previousDetails.id === fileDetails.id
            ? { ...previousDetails, status: FILE_UPLOAD_STATUS.COMPLETED }
            : previousDetails,
        ),
      );
      removeLoadingPhoto(fileDetails);
    });

    setFilesForUpload((previousFiles) => {
      const filteredFiles = previousFiles.filter(file => 
        !(file.status === FILE_UPLOAD_STATUS.FETCHING && file.progress === 100)
      );
      
      return [...filteredFiles, fileDetails];
    });
    albumsFolderStore.setTempFileLoading(true);
    albumsFolderStore.selectedAlbumDetails?.[0]?.photos.push(
      videoObject,
    );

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

  useEffect(() => {
    const files = filesForUpload.filter(
      (file) =>
        (file.status === FILE_UPLOAD_STATUS.IN_PROGRESS ||
        file.status === FILE_UPLOAD_STATUS.SCHEDULED),
    );
    if (files.length > 0) {
      albumsFolderStore.setTempFileUploadLoading(true);
      albumsFolderStore.setTempFileLoading(true);
      files.forEach((file) => {
        albumsFolderStore.selectedAlbumDetails?.[0]?.photos.push(file.asset);
      });
    } else {
      albumsFolderStore.setTempFileUploadLoading(false);
      albumsFolderStore.setTempFileLoading(false);
    }
  }, [albumsFolderStore.selectedAlbumDetails?.[0]?.photos]);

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
  
      const newUploader = new Uploader({
        file: new File([], dropboxFileData.name),
      });
      
      const newFileDetails: FileDetails = {
        id: tempId,
        file: new File([], dropboxFileData.name),
        progress: 0,
        status: FILE_UPLOAD_STATUS.FETCHING,
        albumDetails: albumsFolderStore.selectedAlbumDetails?.[0],
        timeLeft: 0,
        errorMessage: "",
        fileUploadFrom: "Dropbox",
        uploader: newUploader,
        asset: {
          album_id: albumsFolderStore.selectedAlbumDetails?.[0]?.id ?? 0,
          capture_time: null,
          created_time: new Date().toISOString(),
          display_name: "",
          exif: {},
          file_size_bytes: dropboxFileData.bytes,
          file_type: dropboxFileData.isDir ? "directory" : "file",
          filename: dropboxFileData.name,
          id: Math.floor(Math.random() * 1000000),
          ingest_key: '',
          organization_id: organizationDetails?.id ?? "",
          twelve_labs_id: '',
          upload_status: "PENDING",
          user_id: UserStore.user?.id ?? 0,
          variants: {
            p1080: {
              thumbnail_url: dropboxFileData.thumbnailLink,
              s3_uri: "",
              video_url: "",
            },
          },
          video_duration_ms: 0,
        },
      };
      setFilesForUpload((prev) => [...prev, newFileDetails]);
  
      try {
        const downloadLink = dropboxFileData.link.includes("?dl=1")
          ? dropboxFileData.link
          : dropboxFileData.link.includes("?")
          ? `${dropboxFileData.link}&dl=1`
          : `${dropboxFileData.link}?dl=1`;
          const abortController = new AbortController();
          abortControllers[tempId] = abortController;
    
          const downloadedFile = await downloadFileAsStream(
            downloadLink,
            dropboxFileData.name,
            { signal: abortController.signal },
            (progress) => {
              setFilesForUpload((prevFiles) =>
                prevFiles.map((f) =>
                  f.id === tempId ? { ...f, progress } : f
                )
              );
            }
          );     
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

  const downloadFileAsStream = async(
    url: string,
    fileName: string,
    fetchOptions: RequestInit = {},
    onProgress?: (percent: number) => void
  ): Promise<File>  => {
    const response = await fetch(url, fetchOptions);
  
    if (!response.ok) {
      throw new Error(`Failed to fetch file: ${response.statusText}`);
    }
    if (!response.body) {
      throw new Error(`No response body from ${url}`);
    }
  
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
  
        if (contentLength && onProgress) {
          const percent = (receivedLength / contentLength) * 100;
          onProgress(percent);
        }
      }
    }
  
    const blob = new Blob(chunks, { type: response.headers.get("Content-Type") || "" });
    return new File([blob], fileName, { type: blob.type });
  }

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
