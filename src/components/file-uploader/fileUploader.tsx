"use client";
import React, { useRef, useState } from "react";
import { getPresignedURL } from "@/lib/s3Utils";
import { v4 as uuid } from "uuid";
import { useAuth } from "@clerk/nextjs";
import { Icon } from "@iconify/react/dist/iconify.js";
import FileUploadingProgress from "../file-uploading-progress/fileUploadingProgress";
const MAX_FILE_SIZE = 50 * 1024 * 1024 * 1024;


export type fileDetails = { id: string; file: File; progress: number };
const FileUploader: React.FC = () => {
  const { getToken } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const handleClick = () => {
    fileInputRef?.current?.click();
  };
  const [filesForUpload, setFilesForUpload] = useState<fileDetails[]>([]);
  const uploadFileAndTrackProgress = async (
    fileDetails: fileDetails,
    presignedUrl: string,
  ) => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", presignedUrl, true);
      xhr.setRequestHeader("Content-Type", fileDetails.file.type);

      // Track upload progress
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const progress = (event.loaded / event.total) * 100;
          setFilesForUpload((prevFiles) =>
            prevFiles.map((previousDetails) =>
              previousDetails.id === fileDetails.id ? { ...previousDetails, progress } : previousDetails
            )
          );
          console.log(`Upload progress: ${progress.toFixed(2)}%`);
          // You can update progress in your state here to show in the UI
        }
      };

      // Handle completion
      xhr.onload = () => {
        if (xhr.status === 200) {
          resolve(xhr.responseText);
        } else {
          reject(new Error("Upload failed"));
        }
      };

      // Handle errors
      xhr.onerror = () => reject(new Error("Upload error"));
      xhr.ontimeout = () => reject(new Error("Upload timeout"));

      // Send the file
      xhr.send(fileDetails.file);
    });
  };
  const uploadFile = async (file: File) => {
    const token = await getToken(); // TODO - Temp fix for getting latest token
    console.log("access token from clerk =-?", token);
    filesForUpload.map((f) => {
      console.log("file =?", f)
      const condition = f.file.name == file.name && f.progress != 100.00
      console.log(condition)
    }
    )
    const isDuplicate = filesForUpload.some((f) => f.file.name == file.name && f.progress != 100.00);
    if (!isDuplicate) {
      const fileDetails = { id: uuid(), file, progress: 0 };
      await getPresignedURL(
        file,
        token as string,
        async (response: { url: string }) => {
          await uploadFileAndTrackProgress(fileDetails, response.url)
        },
      );
      setFilesForUpload((previousFile) => [...previousFile, fileDetails]);
    }
  };
  const handleFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    event.preventDefault();
    debugger
    const selectedFiles = event.target.files;
    console.log("selected files =>", selectedFiles);
    if (selectedFiles !== null) {
      for (const file of selectedFiles) {
        if (selectedFiles !== null) {
          await uploadFile(file);
        }
      }
    }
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
      {filesForUpload.length > 0 ? (
        <FileUploadingProgress allFiles={filesForUpload} />
      ) : null}
    </>
  );
};

export default FileUploader;
