"use client";
import React, { useEffect, useState } from "react";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { FileDetails } from "@/types/fileUploader";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, formatSecondTimeReadable } from "@/lib/utils";
import { usePathname } from "next/navigation";
import { useUploadContext } from "@/context/upload.context";

export type PropTypes = {
  speed: number;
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
  const { speed } = props;

  const { uploads, setUploads } = useUploadContext();

  const pathname = usePathname();
  const [showDetails, setShowDetails] = useState<boolean>(true);
  const [filteredFiles, setFilteredFiles] = useState<FileDetails[]>(uploads);
  const [currentFilter, setCurrentFilter] = useState<FileFilters>("All");
  const [showProgressBar, setShowProgressBar] = useState<boolean>(true);

  useEffect(() => {
    if (currentFilter === "All") {
      setFilteredFiles([...uploads]);
    }
  }, [uploads, uploads.length, currentFilter]);

  useEffect(() => {
    setShowProgressBar(true);
  }, [uploads.length]);

  const filterOptions = [
    { value: "All", label: "All uploads" },
    { value: "Completed", label: "Completed" },
    { value: "Skipped", label: "Skipped" },
    { value: "Failed", label: "Failed" },
    { value: "Fetching", label: "Fetching" },
  ];

  const handleFilterChange = (filterValue: string) => {
    setCurrentFilter(filterValue as FileFilters);

    switch (filterValue) {
      case "All":
        setFilteredFiles([...uploads]);
        break;
      case "Completed":
        setFilteredFiles(
          [...uploads].filter(
            (file) => file.status === FILE_UPLOAD_STATUS.COMPLETED,
          ),
        );
        break;
      case "Skipped":
        setFilteredFiles(
          [...uploads].filter((file) =>
            [
              FILE_UPLOAD_STATUS.CANCELLED,
              FILE_UPLOAD_STATUS.FAILED,
              FILE_UPLOAD_STATUS.SKIPPED,
            ].includes(file.status),
          ),
        );
        break;
      case "Failed":
        setFilteredFiles(
          [...uploads].filter((file) =>
            [FILE_UPLOAD_STATUS.FAILED].includes(file.status),
          ),
        );
        break;
      case "Fetching":
        setFilteredFiles(
          [...uploads].filter((file) =>
            [FILE_UPLOAD_STATUS.FETCHING].includes(file.status),
          ),
        );
        break;
      default:
        setFilteredFiles([...uploads]);
    }
  };

  const toggleAccordion = () => {
    setShowDetails(!showDetails);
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
    if (fileDetails.status === FILE_UPLOAD_STATUS.SKIPPED) {
      return <CircleX className="text-neutral-200 w-4 h-4 min-w-4" />;
    }
    return <RefreshCcw className="text-neutral-200 w-4 h-4 min-w-4" />;
  };

  const getProgressBarColor = (fileStatus: FILE_UPLOAD_STATUS) => {
    return ![
      FILE_UPLOAD_STATUS.FAILED,
      FILE_UPLOAD_STATUS.CANCELLED,
      FILE_UPLOAD_STATUS.SKIPPED,
    ].includes(fileStatus)
      ? "bg-lime"
      : "bg-red-600";
  };
  const getCheckIconColor = () => {
    if (uploads.some((file) => getBarAndCheckIconColor.includes(file.status)))
      return "bg-[#353b96]";
    if (
      uploads.every((file) =>
        [
          FILE_UPLOAD_STATUS.CANCELLED,
          FILE_UPLOAD_STATUS.FAILED,
          FILE_UPLOAD_STATUS.SKIPPED,
        ].includes(file.status),
      )
    )
      return "bg-[#973737]";
    if (uploads.every((file) => file.status === FILE_UPLOAD_STATUS.COMPLETED))
      return "bg-[#449041]";

    const totalFiles = uploads.length;
    const uploadedFiles = uploads.filter(
      (f) => f.status === FILE_UPLOAD_STATUS.COMPLETED,
    ).length;
    const nonUploadedFiles = uploads.filter((f) =>
      [
        FILE_UPLOAD_STATUS.CANCELLED,
        FILE_UPLOAD_STATUS.FAILED,
        FILE_UPLOAD_STATUS.SKIPPED,
      ].includes(f.status),
    ).length;
    if (uploadedFiles + nonUploadedFiles === totalFiles) return "bg-[#378a67]";
    return "bg-[#353b96]";
  };

  const getBarColor = () => {
    if (uploads.some((file) => getBarAndCheckIconColor.includes(file.status)))
      return "bg-[#2a2f72]";
    if (
      uploads.every((file) =>
        [
          FILE_UPLOAD_STATUS.CANCELLED,
          FILE_UPLOAD_STATUS.FAILED,
          FILE_UPLOAD_STATUS.SKIPPED,
        ].includes(file.status),
      )
    )
      return "bg-[#722a2a]";
    if (uploads.every((file) => file.status === FILE_UPLOAD_STATUS.COMPLETED))
      return "bg-[#30842E]";

    const totalFiles = uploads.length;
    const uploadedFiles = uploads.filter(
      (f) => f.status === FILE_UPLOAD_STATUS.COMPLETED,
    ).length;
    const nonUploadedFiles = uploads.filter((f) =>
      [
        FILE_UPLOAD_STATUS.CANCELLED,
        FILE_UPLOAD_STATUS.FAILED,
        FILE_UPLOAD_STATUS.SKIPPED,
      ].includes(f.status),
    ).length;
    if (uploadedFiles + nonUploadedFiles === totalFiles) return "bg-[#30842E]";
    return "bg-[#2a2f72]";
  };
  if (!showProgressBar) return null;

  const renderTotalTimeRemaining = () => {
    const pending = uploads.filter(
      (f) =>
        f.status === FILE_UPLOAD_STATUS.SCHEDULED ||
        f.status === FILE_UPLOAD_STATUS.IN_PROGRESS,
    );

    let totalSeconds = 0;

    for (const file of pending) {
      // otherwise fall back to speed-based estimate
      // guard: speed must be > 0
      if (speed > 0) {
        const remainingBytes =
          file.fileMetadata.size * (1 - file.progress / 100);
        // uploader.speed is bytes/sec, so seconds = bytes / bytes/sec
        totalSeconds += remainingBytes / speed;
      }
      // if speed is zero, skip this file until we get a real measurement
    }

    if (pending.length === 0) {
      return null;
    }

    // nothing to show (either all done or still waiting on a valid speed)
    if (totalSeconds === 0 || totalSeconds > 60 * 60 * 4) {
      return (
        <div className="flex pb-3 px-4 text-white text-sm">
          <span>Estimating time remaining</span>
        </div>
      );
    }

    return (
      <div className="flex pb-3 px-4 text-white text-sm">
        {totalSeconds < 60
          ? "Less than a minute"
          : formatSecondTimeReadable(Math.ceil(totalSeconds))}{" "}
        remaining
      </div>
    );
  };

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
  };

  return (
    <div
      className={cn(
        "fixed lg:right-6 bottom-6 bg-[#1a1918] w-full lg:max-w-[300px] rounded-t-2xl lg:rounded-b-2xl border border-solid border-[#ffffff24] overflow-hidden z-[100]",
        pathname.includes("projects/") && "bottom-24",
      )}
    >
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
          <div className="px-4 pb-3">
            <Select value={currentFilter} onValueChange={handleFilterChange}>
              <SelectTrigger className="w-auto bg-[#ffffff1a] border-none text-white text-xs h-auto py-1 px-3 rounded-full inline-flex [&>svg]:text-white [&>svg]:w-3 [&>svg]:h-3">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-neutral-800 border-neutral-700 text-white z-[9999]">
                {filterOptions.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="focus:bg-neutral-700 focus:text-white text-xs"
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
                      {fileDetails.status === FILE_UPLOAD_STATUS.FETCHING ||
                      fileDetails.status === FILE_UPLOAD_STATUS.IN_PROGRESS
                        ? ""
                        : fileDetails.status === FILE_UPLOAD_STATUS.COMPLETED
                          ? "Uploaded to "
                          : fileDetails.status === FILE_UPLOAD_STATUS.SKIPPED
                            ? "Skipped"
                            : [
                                  FILE_UPLOAD_STATUS.FAILED,
                                  FILE_UPLOAD_STATUS.CANCELLED,
                                ].includes(fileDetails.status)
                              ? "Cancelled Uploading: " +
                                fileDetails.errorMessage +
                                " to "
                              : FILE_UPLOAD_STATUS.SCHEDULED ===
                                  fileDetails.status
                                ? "Preparing to upload to "
                                : ""}
                      {![
                        FILE_UPLOAD_STATUS.FETCHING,
                        FILE_UPLOAD_STATUS.IN_PROGRESS,
                      ].includes(fileDetails.status) && (
                        <span className="ml-1 underline">
                          {fileDetails?.albumDetails?.name ?? "My Content"}
                        </span>
                      )}
                      {[
                        FILE_UPLOAD_STATUS.CANCELLED,
                        FILE_UPLOAD_STATUS.SKIPPED,
                      ].includes(fileDetails.status) &&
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
                          {formatSecondTimeReadable(fileDetails.timeLeft)}{" "}
                          remaining
                        </span>
                      ) : null}
                    </span>
                  </div>
                </div>
                {fileDetails.progress > 100 &&
                ![
                  FILE_UPLOAD_STATUS.FAILED,
                  FILE_UPLOAD_STATUS.CANCELLED,
                  FILE_UPLOAD_STATUS.SKIPPED,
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
            {uploads.some((f) =>
              [
                FILE_UPLOAD_STATUS.IN_PROGRESS,
                FILE_UPLOAD_STATUS.SCHEDULED,
              ].includes(f.status),
            ) ? (
              <RefreshCcw className="text-neutral-200 w-5 h-5 animate-spin" />
            ) : (
              <CheckIcon className="text-neutral-200 w-5 h-5" />
            )}
          </div>
          <div className="flex-1 p-2">
            <span className="text-white text-xs font-semibold">
              {uploads.every(
                (f) => f.status === FILE_UPLOAD_STATUS.COMPLETED,
              ) && "Upload successful!"}
              {uploads.some((f) =>
                [
                  FILE_UPLOAD_STATUS.IN_PROGRESS,
                  FILE_UPLOAD_STATUS.SCHEDULED,
                ].includes(f.status),
              ) && "Uploading your files"}
              {uploads.some((f) => f.status === FILE_UPLOAD_STATUS.SKIPPED) &&
                "Uploads skipped"}
              {uploads.some((f) =>
                [
                  FILE_UPLOAD_STATUS.FAILED,
                  FILE_UPLOAD_STATUS.CANCELLED,
                ].includes(f.status),
              ) && "Upload cancelled"}
            </span>
            <p className="text-[10px] text-white">
              {uploads.filter((f) => f.progress > 99.99).length} of{" "}
              {
                uploads.filter((f) => f.status !== FILE_UPLOAD_STATUS.FAILED)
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
