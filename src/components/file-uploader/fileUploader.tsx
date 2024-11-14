"use client";
import React, { useRef, useState } from "react";
import { getPresignedURL } from "@/lib/s3Utils";
import { v4 as uuid } from "uuid";
import { useAuth } from "@clerk/nextjs";
import { Icon } from "@iconify/react/dist/iconify.js";
import FileUploadingProgress from "../file-uploading-progress/fileUploadingProgress";
const MAX_FILE_SIZE = 50 * 1024 * 1024 * 1024;

export type UPLOAD_STATUS = "All" | "Completed" | "Skipped" | "Failed";
export type fileDetails = {
  id: string;
  file: File;
  progress: number;
  status: UPLOAD_STATUS;
  xhr?: XMLHttpRequest;
};

const FileUploader: React.FC = () => {
  const { getToken } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showProgressBar, setShowProgressBar] = useState<boolean>(false);
  const handleClick = () => {
    fileInputRef?.current?.click();
  };
  const [filesForUpload, setFilesForUpload] = useState<fileDetails[]>([]);

  const handleCancelClik = (fileDetails: fileDetails) => {
    fileDetails.xhr?.abort()
    setFilesForUpload(
      filesForUpload.map((file: fileDetails) => {
        if (file.id === fileDetails.id) {
          file.status = "Failed";
          return file;
        }
        return file;
      }),
    );
  };
  const uploadFileAndTrackProgress = async (
    fileDetails: fileDetails,
    presignedUrl: string,
  ) => {
    if (fileDetails.status === "All") {
      setShowProgressBar(true)
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        fileDetails.xhr = xhr
        xhr.open("PUT", presignedUrl, true);
        xhr.setRequestHeader("Content-Type", fileDetails.file.type);

        // Track upload progress
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const progress = (event.loaded / event.total) * 100;
            const status: UPLOAD_STATUS =
              progress.toFixed(2) == "100" ? "Completed" : "All";
            setFilesForUpload((prevFiles) =>
              prevFiles.map((previousDetails) =>
                previousDetails.id === fileDetails.id
                  ? { ...previousDetails, progress, status }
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
                  ? { ...previousDetails, status: "Completed" }
                  : previousDetails,
              ),
            );
            resolve(xhr.responseText);
          } else {
            setFilesForUpload((prevFiles) =>
              prevFiles.map((previousDetails) =>
                previousDetails.id === fileDetails.id
                  ? { ...previousDetails, status: "Failed" }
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
    const token = await getToken(); // TODO - Temp fix for getting latest token
    const isDuplicate = filesForUpload.some(
      (f) => f.file.name == file.name && f.status === "All",
    );
    if (!isDuplicate) {
      const fileDetails: fileDetails = {
        id: uuid(),
        file,
        progress: 0,
        status: file.size < MAX_FILE_SIZE ? "All" : "Failed",
      };

      await getPresignedURL(
        file,
        token as string,
        async (response: { url: string }) => {
          await uploadFileAndTrackProgress(fileDetails, response.url);
        },
      );
      setFilesForUpload((previousFile) => [...previousFile, fileDetails]);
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
        />
      </div>
      {showProgressBar ? (
        <FileUploadingProgress
          allFiles={filesForUpload}
          onCancelUpload= {handleCancelClik}
          setShowProgressBar = {setShowProgressBar}
        />
      ) : null}
    </>
  );
};

export default FileUploader;
