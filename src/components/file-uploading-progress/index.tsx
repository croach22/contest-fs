"use client";
import React, { useEffect, useState } from "react";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { FileDetails } from "@/types/fileUploder";
import {
  CheckCircle2,
  CheckIcon,
  ChevronDown,
  ChevronUp,
  CircleAlert,
  CircleX,
  RefreshCcw,
  XIcon,
} from "lucide-react";
import { Button } from "../ui/button";

export type PropTypes = {
  allFiles: FileDetails[];
  onCancelUpload: (file: FileDetails) => Promise<void>;
};

const getBarAndCheckIconColor = [
  FILE_UPLOAD_STATUS.IN_PROGRESS,
  FILE_UPLOAD_STATUS.SCHEDULED,
  FILE_UPLOAD_STATUS.FETCHING,
];

export type FileFilters =
  | "All"
  | "Completed"
  | "Skipped"
  | "Failed"
  | "Fetching";
function FileUploadingProgress(props: Readonly<PropTypes>) {
  const { allFiles, onCancelUpload } = props;
  const [showDetails, setShowDetails] = useState<boolean>(true);
  const [filteredFiles, setFilteredFiles] = useState<FileDetails[]>(allFiles);
  const [currentFilter, setCurrentFilter] = useState<FileFilters>("All");
  const [showProgressBar, setShowProgressBar] = useState<boolean>(true);

  useEffect(() => {
    if (currentFilter === "All") {
      setFilteredFiles([...allFiles]);
    }
  }, [allFiles, allFiles.length, currentFilter]);

  useEffect(() => {
    setShowProgressBar(true);
  }, [allFiles.length]);

  const filterButtons = [
    {
      id: 1,
      name: "All uploads",
      filter: "All",
      onClick: () => {
        setCurrentFilter("All");
        setFilteredFiles([...allFiles]);
      },
    },
    {
      id: 2,
      name: "Completed",
      filter: "Completed",
      onClick: () => {
        setCurrentFilter("Completed");
        setFilteredFiles(
          [...allFiles].filter(
            (file) => file.status === FILE_UPLOAD_STATUS.COMPLETED,
          ),
        );
      },
    },
    {
      id: 3,
      name: "Skipped",
      filter: "Skipped",
      onClick: () => {
        setCurrentFilter("Skipped");
        setFilteredFiles(
          [...allFiles].filter((file) =>
            [FILE_UPLOAD_STATUS.CANCELLED, FILE_UPLOAD_STATUS.FAILED].includes(
              file.status,
            ),
          ),
        );
      },
    },
    {
      id: 4,
      name: "Failed",
      filter: "Failed",
      onClick: () => {
        setCurrentFilter("Failed");
        setFilteredFiles(
          [...allFiles].filter((file) =>
            [FILE_UPLOAD_STATUS.FAILED].includes(file.status),
          ),
        );
      },
    },
    {
      id: 5,
      name: "Fetching",
      filter: "Fetching",
      onClick: () => {
        setCurrentFilter("Fetching");
        setFilteredFiles(
          [...allFiles].filter((file) =>
            [FILE_UPLOAD_STATUS.FETCHING].includes(file.status),
          ),
        );
      },
    },
  ];

  const formatRemaingTime = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    if (hrs > 0) {
      return `${hrs} ${hrs > 1 ? "hours" : "hour"} ${mins} minutes`;
    } else if (mins > 0) {
      return `${mins} ${mins > 1 ? "minutes" : "minute"}`;
    } else {
      return `${secs} seconds`;
    }
  };

  const toggleAccordion = () => {
    setShowDetails(!showDetails);
  };

  const handleCancelClik = (file: FileDetails) => {
    onCancelUpload(file);
  };

  const getIcon = (fileDetails: FileDetails) => {
    if (fileDetails.status === FILE_UPLOAD_STATUS.COMPLETED) {
      return <CheckCircle2 className="text-neutral-200 w-4 h-4 min-w-4" />;
    }
    if (fileDetails.status === FILE_UPLOAD_STATUS.FAILED) {
      return <CircleAlert className="text-neutral-200 w-4 h-4 min-w-4" />;
    }
    if (fileDetails.status === FILE_UPLOAD_STATUS.CANCELLED) {
      return <CircleX className="text-neutral-200 w-4 h-4 min-w-4" />;
    }
    return <RefreshCcw className="text-neutral-200 w-4 h-4 min-w-4" />;
  };

  const getProgressBarColor = (fileStatus: FILE_UPLOAD_STATUS) => {
    return ![FILE_UPLOAD_STATUS.FAILED, FILE_UPLOAD_STATUS.CANCELLED].includes(
      fileStatus,
    )
      ? "bg-lime"
      : "bg-red-600";
  };
  const getCheckIconColor = () => {
    if (allFiles.some((file) => getBarAndCheckIconColor.includes(file.status)))
      return "bg-[#353b96]";
    if (
      allFiles.every((file) =>
        [FILE_UPLOAD_STATUS.CANCELLED, FILE_UPLOAD_STATUS.FAILED].includes(
          file.status,
        ),
      )
    )
      return "bg-[#973737]";
    if (allFiles.every((file) => file.status === FILE_UPLOAD_STATUS.COMPLETED))
      return "bg-[#449041]";

    const totalFiles = allFiles.length;
    const uploadedFiles = allFiles.filter(
      (f) => f.status === FILE_UPLOAD_STATUS.COMPLETED,
    ).length;
    const nonUploadedFiles = allFiles.filter((f) =>
      [FILE_UPLOAD_STATUS.CANCELLED, FILE_UPLOAD_STATUS.FAILED].includes(
        f.status,
      ),
    ).length;
    if (uploadedFiles + nonUploadedFiles === totalFiles) return "bg-[#378a67]";
    return "bg-[#353b96]";
  };

  const getBarColor = () => {
    if (allFiles.some((file) => getBarAndCheckIconColor.includes(file.status)))
      return "bg-[#2a2f72]";
    if (
      allFiles.every((file) =>
        [FILE_UPLOAD_STATUS.CANCELLED, FILE_UPLOAD_STATUS.FAILED].includes(
          file.status,
        ),
      )
    )
      return "bg-[#722a2a]";
    if (allFiles.every((file) => file.status === FILE_UPLOAD_STATUS.COMPLETED))
      return "bg-[#30842E]";

    const totalFiles = allFiles.length;
    const uploadedFiles = allFiles.filter(
      (f) => f.status === FILE_UPLOAD_STATUS.COMPLETED,
    ).length;
    const nonUploadedFiles = allFiles.filter((f) =>
      [FILE_UPLOAD_STATUS.CANCELLED, FILE_UPLOAD_STATUS.FAILED].includes(
        f.status,
      ),
    ).length;
    if (uploadedFiles + nonUploadedFiles === totalFiles) return "bg-[#30842E]";
    return "bg-[#2a2f72]";
  };
  if (!showProgressBar) return null;

  const renderTotalTimeRemaining = () => {
    const filteredFiles = allFiles
      .filter(
        (file) =>
          file.timeLeft > 0 && file.status !== FILE_UPLOAD_STATUS.CANCELLED,
      )
      .filter((file) => file.status !== FILE_UPLOAD_STATUS.FAILED);

    const totalTimeLeft = filteredFiles.reduce(
      (acc, file) => acc + file.timeLeft,
      0,
    );

    if (totalTimeLeft > 0) {
      return (
        <div className="flex pb-3 px-4 text-white text-sm">
          {formatRemaingTime(totalTimeLeft)} remaining
        </div>
      );
    }
    return null;
  };

  return (
    <div className="fixed right-4 bottom-4 bg-[#1a1918] w-full max-w-[440px] rounded-2xl border border-solid border-[#ffffff24] overflow-hidden z-[99999]">
      {showDetails ? (
        <React.Fragment>
          <div className="flex items-center justify-between py-3 px-4">
            <span className="text-white text-base">Uploads</span>
            <div className="flex gap-1">
              <button
                onClick={toggleAccordion}
                className="h-auto w-auto p-0 text-white"
              >
                <ChevronDown className="w-6 h-6" />
              </button>
            </div>
          </div>
          {renderTotalTimeRemaining()}
          <div className="flex flex-wrap pr-3 pb-3 pl-4 gap-1">
            {filterButtons.map((fb) => (
              <button
                id={fb.id.toString()}
                key={fb.id}
                className={` p-0.5 px-2 ${fb.filter === currentFilter ? "bg-[#f7f5f2] text-[#1e1919]" : "bg-[#ffffff1a] text-white"} text-xs rounded-full`}
                onClick={fb.onClick}
              >
                {fb.name}
              </button>
            ))}
          </div>
          <div className="max-h-52 overflow-auto custom-scroll">
            {filteredFiles.map((fileDetails: FileDetails, index: number) => (
              <div key={index} className="flex gap-2 px-4 py-2 items-center">
                {getIcon(fileDetails)}

                <div className="flex flex-col text-white flex-1 w-80">
                  <label className="text-xs mb-1 truncate">
                    {fileDetails.fileMetadata.name}
                  </label>
                  <div className="w-full bg-gray-200 my-3 mt-2 rounded-full h-1 dark:bg-gray-700">
                    <div
                      className={`${getProgressBarColor(fileDetails.status)} h-1 rounded-full`}
                      style={{
                        width: fileDetails.progress.toString() + "%",
                      }}
                    ></div>
                  </div>
                  <div className="flex w-full gap-2 items-center">
                    <span className="bg-[#ffffff1a] text-white uppercase rounded-full text-[10px] font-semibold py-0.5 px-2">
                      {fileDetails.fileMetadata.name.split(".").pop()}
                    </span>

                    <span className="text-[10px] text-[#bbb5ae] flex flex-1 items-center">
                      {fileDetails.status === FILE_UPLOAD_STATUS.FETCHING
                        ? `Fetching from ${fileDetails.fileUploadFrom} `
                        : fileDetails.status === FILE_UPLOAD_STATUS.COMPLETED
                          ? "Uploaded "
                          : [
                                FILE_UPLOAD_STATUS.FAILED,

                                FILE_UPLOAD_STATUS.CANCELLED,
                              ].includes(fileDetails.status)
                            ? "Cancelled Uploading "
                            : FILE_UPLOAD_STATUS.SCHEDULED ===
                                fileDetails.status
                              ? "Preparing to upload "
                              : "Uploading "}
                      to
                      <span className="ml-1 underline">
                        {fileDetails?.albumDetails?.name ?? "My Content"}
                      </span>
                      {fileDetails.status === FILE_UPLOAD_STATUS.CANCELLED &&
                      fileDetails.errorMessage ? (
                        <div className="relative group inline-block">
                          <CircleAlert className="text-neutral-100 w-3 h-3" />
                          <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden w-max whitespace-nowrap rounded bg-red-300 px-3 py-1 text-sm text-gray-900 opacity-0 group-hover:block group-hover:opacity-100">
                            {fileDetails.errorMessage}
                          </span>
                        </div>
                      ) : null}
                      {fileDetails.timeLeft > 0 &&
                      [
                        FILE_UPLOAD_STATUS.IN_PROGRESS,
                        FILE_UPLOAD_STATUS.FETCHING,
                      ].includes(fileDetails.status) ? (
                        <span className="ml-auto">
                          {" "}
                          {formatRemaingTime(fileDetails.timeLeft)} remaining
                        </span>
                      ) : null}
                    </span>
                  </div>
                </div>
                {fileDetails.progress > 100 &&
                ![
                  FILE_UPLOAD_STATUS.FAILED,
                  FILE_UPLOAD_STATUS.CANCELLED,
                  FILE_UPLOAD_STATUS.FETCHING,
                  FILE_UPLOAD_STATUS.SCHEDULED,
                ].includes(fileDetails.status) ? (
                  <div className="flex gap-2 items-center">
                    <Button
                      className="bg-white text-black text-xs px-2 py-0.5 h-5 w-auto"
                      size="sm"
                      onClick={() => handleCancelClik(fileDetails)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </React.Fragment>
      ) : null}

      <div className="p-2">
        <div
          className={`flex items-center rounded-[8px] overflow-hidden ${getBarColor()} h-14 pr-4`}
        >
          <div
            className={`flex gap-2 m-2 mr-0 rounded w-10 h-10 items-center justify-center ${getCheckIconColor()}`}
          >
            {allFiles.some((f) =>
              [
                FILE_UPLOAD_STATUS.IN_PROGRESS,
                FILE_UPLOAD_STATUS.SCHEDULED,
              ].includes(f.status),
            ) ? (
              <RefreshCcw className="text-neutral-200 w-5 h-5" />
            ) : (
              <CheckIcon className="text-neutral-200 w-5 h-5" />
            )}
          </div>
          <div className="flex-1 p-2">
            <span className="text-white text-xs font-semibold">
              {allFiles.every((f) => f.status !== FILE_UPLOAD_STATUS.COMPLETED)
                ? allFiles.every((f) =>
                    [
                      FILE_UPLOAD_STATUS.FAILED,
                      FILE_UPLOAD_STATUS.CANCELLED,
                    ].includes(f.status),
                  )
                  ? "Upload cancelled"
                  : "Uploading your files"
                : "Upload successful!"}
            </span>
            <p className="text-[10px] text-white">
              {allFiles.filter((f) => f.progress > 99.99).length} of{" "}
              {
                allFiles.filter((f) => f.status !== FILE_UPLOAD_STATUS.FAILED)
                  .length
              }{" "}
              uploads complete
            </p>
          </div>
          {!showDetails ? (
            <div className="flex gap-1">
              <button
                onClick={toggleAccordion}
                className="h-auto w-auto p-0 text-white"
              >
                <ChevronUp className="w-6 h-6" />
              </button>
              <button
                className="h-auto test w-auto p-0 text-white"
                onClick={() => setShowProgressBar(false)}
              >
                <XIcon className="w-6 h-6" />
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export default FileUploadingProgress;
