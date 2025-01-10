"use client";
import React, { useEffect, useState } from "react";
import { FILE_UPLOAD_STATUS } from "@/interfaces/common-enums";
import { fileDetails } from "@/types/fileUploder";

export type PropTypes = {
  allFiles: fileDetails[];
  onCancelUpload: (file: fileDetails) => void;
  setShowProgressBar: (flag: boolean) => void;
};
export type FileFilters = "All" | "Completed" | "Skipped" | "Failed" | "Fetching";
function FileUploadingProgress(props: PropTypes) {
  const { allFiles, onCancelUpload, setShowProgressBar } = props;
  const [showDetails, setShowDetails] = useState<boolean>(true);
  const [filteredFiles, setFilteredFiles] = useState<fileDetails[]>(allFiles);
  const [currentFilter, setCurrentFilter] = useState<FileFilters>("All");
  useEffect(() => {
    if (currentFilter === "All") {
      setFilteredFiles([...allFiles]);
    }
  }, [allFiles, allFiles.length, currentFilter]);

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

  const handleCancelClik = (file: fileDetails) => {
    onCancelUpload(file);
  };

  const getIcon = (fileDetails: fileDetails) => {
    if (fileDetails.status === FILE_UPLOAD_STATUS.COMPLETED) {
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          width="24"
          height="24"
          role="status"
          focusable="false"
          aria-label="Upload complete"
        >
          <path
            d="M12 4c-5.159 0-8 2.841-8 8s2.841 8 8 8 8-2.841 8-8-2.841-8-8-8Zm0 14.5c-4.374 0-6.5-2.126-6.5-6.5 0-4.374 2.126-6.5 6.5-6.5 4.374 0 6.5 2.126 6.5 6.5 0 4.374-2.126 6.5-6.5 6.5Z"
            fill="#bbb5ae"
            vectorEffect="non-scaling-stroke"
          ></path>
          <path
            d="m11 13.44-1.97-1.97-1.06 1.06L11 15.56l5.03-5.03-1.06-1.06L11 13.44Z"
            fill="#bbb5ae"
            vectorEffect="non-scaling-stroke"
          ></path>
        </svg>
      );
    }
    if (fileDetails.status === FILE_UPLOAD_STATUS.FAILED) {
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          height="24px"
          viewBox="0 -960 960 960"
          width="24px"
          fill="#bbb5ae"
        >
          <path d="m336-280 144-144 144 144 56-56-144-144 144-144-56-56-144 144-144-144-56 56 144 144-144 144 56 56ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z" />
        </svg>
      );
    }
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        height="20"
        viewBox="0 -960 960 960"
        width="20px"
        fill="#bbb5ae"
      >
        <path d="M204-318q-22-38-33-78t-11-82q0-134 93-228t227-94h7l-64-64 56-56 160 160-160 160-56-56 64-64h-7q-100 0-170 70.5T240-478q0 26 6 51t18 49l-60 60ZM481-40 321-200l160-160 56 56-64 64h7q100 0 170-70.5T720-482q0-26-6-51t-18-49l60-60q22 38 33 78t11 82q0 134-93 228t-227 94h-7l64 64-56 56Z" />
      </svg>
    );
  };

  const getProgressBarColor = (fileStatus: FILE_UPLOAD_STATUS) => {
    return ![FILE_UPLOAD_STATUS.FAILED, FILE_UPLOAD_STATUS.CANCELLED].includes(
      fileStatus,
    )
      ? "bg-green-600"
      : "bg-red-600";
  };
  const getCheckIconColor = () => {
    if (
      allFiles.some((file) =>
        [FILE_UPLOAD_STATUS.IN_PROGRESS, FILE_UPLOAD_STATUS.SCHEDULED,FILE_UPLOAD_STATUS.FETCHING].includes(
          file.status,
        ),
      )
    )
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
      return "bg-[#378a67]";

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
    if (
      allFiles.some((file) =>
        [FILE_UPLOAD_STATUS.IN_PROGRESS, FILE_UPLOAD_STATUS.SCHEDULED,FILE_UPLOAD_STATUS.FETCHING].includes(
          file.status,
        ),
      )
    )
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
      return "bg-[#2a7253]";

    const totalFiles = allFiles.length;
    const uploadedFiles = allFiles.filter(
      (f) => f.status === FILE_UPLOAD_STATUS.COMPLETED,
    ).length;
    const nonUploadedFiles = allFiles.filter((f) =>
      [FILE_UPLOAD_STATUS.CANCELLED, FILE_UPLOAD_STATUS.FAILED].includes(
        f.status,
      ),
    ).length;
    if (uploadedFiles + nonUploadedFiles === totalFiles) return "bg-[#2a7253]";
    return "bg-[#2a2f72]";
  };
  return (
    <React.Fragment>
      <div className="fixed right-4 bottom-4 bg-[#1a1918] w-full max-w-[440px] rounded-2xl border border-solid border-[#ffffff24] overflow-hidden z-[99999]">
        {showDetails ? (
          <React.Fragment>
            <div className="flex items-center justify-between  py-3 px-4">
              <span className="text-white text-base">Uploads</span>
              <div className="flex gap-1">
                <button
                  onClick={toggleAccordion}
                  className="h-auto w-auto p-0 text-white"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    width="24"
                    height="24"
                    role="presentation"
                    focusable="false"
                  >
                    <path
                      d="m5.25 9.25 6.5 6.25 6.5-6.25"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeMiterlimit="10"
                      vectorEffect="non-scaling-stroke"
                    ></path>
                  </svg>
                </button>
                <button
                  onClick={() => setShowProgressBar(false)}
                  className="h-auto w-auto p-0 text-white"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    width="24"
                    height="24"
                    role="presentation"
                    focusable="false"
                  >
                    <path
                      d="m17.5 6.5-11 11m11 0-11-11"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeMiterlimit="10"
                      vectorEffect="non-scaling-stroke"
                    ></path>
                  </svg>
                </button>
              </div>
            </div>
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
              {filteredFiles.map((fileDetails: fileDetails, index: number) => (
                <div key={index} className="flex gap-2 px-4 py-2 items-center">
                  {getIcon(fileDetails)}

                  <div className="flex flex-col text-white flex-1">
                    <label className="text-xs mb-1">
                      <a href="">{fileDetails.file.name}</a>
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
                        {fileDetails.file.name.split(".").pop()}
                      </span>
                      <span className="text-[10px] text-[#bbb5ae] flex flex-1 items-center">
                      {
                          fileDetails.status === FILE_UPLOAD_STATUS.FETCHING
                            ? `Fetching from ${fileDetails.fileUploadFrom} `
                            : fileDetails.status === FILE_UPLOAD_STATUS.COMPLETED
                            ? "Uploaded "
                            : [
                                FILE_UPLOAD_STATUS.FAILED,
                                FILE_UPLOAD_STATUS.CANCELLED,
                              ].includes(fileDetails.status)
                            ? "Cancelled Uploading "
                            : "Uploading "
                        }
                        to
                        <a className="ml-1 underline">
                          {fileDetails?.albumDetails?.name ?? "My Content"}
                        </a>
                        {fileDetails.status === FILE_UPLOAD_STATUS.CANCELLED &&
                        fileDetails.errorMessage ? (
                          <div className="relative group inline-block">
                            <svg
                              className="w-3 h-3 fill-current text-white"
                              xmlns="http://www.w3.org/2000/svg"
                              x="0px"
                              y="0px"
                              viewBox="0 0 50 50"
                            >
                              <path d="M 25 2 C 12.309295 2 2 12.309295 2 25 C 2 37.690705 12.309295 48 25 48 C 37.690705 48 48 37.690705 48 25 C 48 12.309295 37.690705 2 25 2 z M 25 4 C 36.609824 4 46 13.390176 46 25 C 46 36.609824 36.609824 46 25 46 C 13.390176 46 4 36.609824 4 25 C 4 13.390176 13.390176 4 25 4 z M 25 11 A 3 3 0 0 0 22 14 A 3 3 0 0 0 25 17 A 3 3 0 0 0 28 14 A 3 3 0 0 0 25 11 z M 21 21 L 21 23 L 22 23 L 23 23 L 23 36 L 22 36 L 21 36 L 21 38 L 22 38 L 23 38 L 27 38 L 28 38 L 29 38 L 29 36 L 28 36 L 27 36 L 27 21 L 26 21 L 22 21 L 21 21 z"></path>
                            </svg>
                            <span className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden w-max whitespace-nowrap rounded bg-red-300 px-3 py-1 text-sm text-gray-900 opacity-0 group-hover:block group-hover:opacity-100">
                              {fileDetails.errorMessage}
                            </span>
                          </div>
                        ) : null}
                        {fileDetails.timeLeft > 0 &&
                        [FILE_UPLOAD_STATUS.IN_PROGRESS, FILE_UPLOAD_STATUS.FETCHING].includes(
                          fileDetails.status,
                        ) ? (
                          <span className="ml-auto">
                            {formatRemaingTime(fileDetails.timeLeft)} remaining
                          </span>
                        ) : null}
                      </span>
                    </div>
                  </div>
                  {fileDetails.progress < 100 &&
                  ![
                    FILE_UPLOAD_STATUS.FAILED,
                    FILE_UPLOAD_STATUS.CANCELLED,
                  ].includes(fileDetails.status) ? (
                    <div className="flex gap-2 items-center">
                      <button
                        onClick={() => handleCancelClik(fileDetails)}
                        className="bg-transparent border border-solid border-white bg-white text-black  text-xs  rounded px-2.5 py-0 w-auto"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </React.Fragment>
        ) : null}

        <div className="p-2">
          <div
            className={`flex rounded-[8px] overflow-hidden ${getBarColor()} h-14 pr-4`}
          >
            <div className={`flex gap-2 ${getCheckIconColor()}`}>
              <span>
                {allFiles.some((f) =>
                  [
                    FILE_UPLOAD_STATUS.IN_PROGRESS,
                    FILE_UPLOAD_STATUS.SCHEDULED,
                    FILE_UPLOAD_STATUS.FETCHING
                  ].includes(f.status),
                ) ? (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    height="52"
                    viewBox="0 -960 960 960"
                    width="48"
                    fill="#bbb5ae"
                  >
                    <path d="M204-318q-22-38-33-78t-11-82q0-134 93-228t227-94h7l-64-64 56-56 160 160-160 160-56-56 64-64h-7q-100 0-170 70.5T240-478q0 26 6 51t18 49l-60 60ZM481-40 321-200l160-160 56 56-64 64h7q100 0 170-70.5T720-482q0-26-6-51t-18-49l60-60q22 38 33 78t11 82q0 134-93 228t-227 94h-7l64 64-56 56Z" />
                  </svg>
                ) : (
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    xmlnsXlink="http://www.w3.org/1999/xlink"
                    viewBox="0 0 64 64"
                    width="64"
                    height="64"
                    preserveAspectRatio="xMidYMid meet"
                    style={{
                      width: "100%",
                      height: "100%",
                      transform: "translate3d(0px, 0px, 0px)",
                      contentVisibility: "visible",
                    }}
                  >
                    <defs>
                      <clipPath id="__lottie_element_218">
                        <rect width="64" height="64" x="0" y="0"></rect>
                      </clipPath>
                      <image xlinkHref="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAgCAYAAAABtRhCAAAACXBIWXMAAAABAAAAAQBPJcTWAAAAJHpUWHRDcmVhdG9yAAAImXNMyU9KVXBMK0ktUnBNS0tNLikGAEF6Bs5qehXFAAABvklEQVRIibWWfXGDQBDF32UqAAeNg+KgVEGREAmtg0pAAhKoA+ogEi4OiILXPwKdzWOPXAh9M5khs3v729v72oAFkdwDqAFUAEoAzwnXE4AjgB5AF0KIS3E9UEWy53r1JKtcWPMASNVo/CCwHsCrk8e3KZmnCpeSvzu2nxDCfLYkW8luIPlFslgoiMYoxjGDxGrVsRaHI8kyF+SAyzGGVW0dosxsLwEOJDs7OgO6l5nGyVBJJgcpkWaaBTSJWlW6K6MMcGG5wDGGrV6zw2WHTepsdgBejO0E4BPA2/jLVWe+K0jifwvL64MfecdutaJsyJ3YB/Ntz2MTQhiwTlfjFJjScSVsplzgZnpKGUIIIWV7RDsAZ/O/+geGjXkGr2+QuDVNzmHn3Qb17TDZML2jD14Wq8+cwAqNa406y3YDoD53B3XQlmI11IH1npM+J6ugDmz23Fnn0oH2OWs6rplWaeCthzwBHbiwe3nZjd6YvK5hhEbO1dsgo5/XTsZsmAlWUNoKo5bztZrU8ZFjlSiXp8Wyr5mt1/5NoLvayXvAekGQ5MfmoBHm7d5phqt72BRM70XVJvevBSbbRaOsNuQXkXaQ8biMpyMAAAAASUVORK5CYII="></image>
                      <clipPath id="__lottie_element_223">
                        <path d="M0,0 L28,0 L28,32 L0,32z"></path>
                      </clipPath>
                    </defs>
                    <g clipPath="url(#__lottie_element_218)">
                      <g
                        clipPath="url(#__lottie_element_223)"
                        style={{ display: "block" }}
                        transform="matrix(0.9563047289848328,-0.2923716902732849,0.2923716902732849,0.9563047289848328,13.933786392211914,-29.207672119140625)"
                        opacity="1"
                      >
                        <g
                          style={{ display: "block" }}
                          transform="matrix(1,0,0,1,0,0)"
                          opacity="1"
                        >
                          <image
                            width="28px"
                            height="32px"
                            preserveAspectRatio="xMidYMid slice"
                            xlinkHref="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAgCAYAAAABtRhCAAAACXBIWXMAAAABAAAAAQBPJcTWAAAAJHpUWHRDcmVhdG9yAAAImXNMyU9KVXBMK0ktUnBNS0tNLikGAEF6Bs5qehXFAAABvklEQVRIibWWfXGDQBDF32UqAAeNg+KgVEGREAmtg0pAAhKoA+ogEi4OiILXPwKdzWOPXAh9M5khs3v729v72oAFkdwDqAFUAEoAzwnXE4AjgB5AF0KIS3E9UEWy53r1JKtcWPMASNVo/CCwHsCrk8e3KZmnCpeSvzu2nxDCfLYkW8luIPlFslgoiMYoxjGDxGrVsRaHI8kyF+SAyzGGVW0dosxsLwEOJDs7OgO6l5nGyVBJJgcpkWaaBTSJWlW6K6MMcGG5wDGGrV6zw2WHTepsdgBejO0E4BPA2/jLVWe+K0jifwvL64MfecdutaJsyJ3YB/Ntz2MTQhiwTlfjFJjScSVsplzgZnpKGUIIIWV7RDsAZ/O/+geGjXkGr2+QuDVNzmHn3Qb17TDZML2jD14Wq8+cwAqNa406y3YDoD53B3XQlmI11IH1npM+J6ugDmz23Fnn0oH2OWs6rplWaeCthzwBHbiwe3nZjd6YvK5hhEbO1dsgo5/XTsZsmAlWUNoKo5bztZrU8ZFjlSiXp8Wyr5mt1/5NoLvayXvAekGQ5MfmoBHm7d5phqt72BRM70XVJvevBSbbRaOsNuQXkXaQ8biMpyMAAAAASUVORK5CYII="
                          ></image>
                        </g>
                      </g>
                      <g
                        style={{ display: "block" }}
                        transform="matrix(1,0,0,1,9.24799919128418,13.726999282836914)"
                        opacity="1"
                      >
                        <g
                          opacity="1"
                          transform="matrix(1,0,0,1,22.75200080871582,18.273000717163086)"
                        >
                          <path
                            strokeLinecap="butt"
                            strokeLinejoin="miter"
                            fillOpacity="0"
                            strokeMiterlimit="10"
                            stroke="rgb(255,255,255)"
                            strokeOpacity="1"
                            strokeWidth="4"
                            d=" M-12.751999855041504,-0.7919999957084656 C-12.751999855041504,-0.7919999957084656 -3.671999931335449,8.27299976348877 -3.671999931335449,8.27299976348877 C-3.671999931335449,8.27299976348877 12.751999855041504,-8.27299976348877 12.751999855041504,-8.27299976348877"
                          ></path>
                        </g>
                      </g>
                    </g>
                  </svg>
                )}
              </span>
            </div>
            <div className="flex-1 p-2">
              <span className="text-white text-xs font-semibold">
                {allFiles.every(
                  (f) => f.status !== FILE_UPLOAD_STATUS.COMPLETED,
                )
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
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    width="24"
                    height="24"
                    role="presentation"
                    focusable="false"
                  >
                    <path
                      d="m5.25 14.75 6.5-6.25 6.5 6.25"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeMiterlimit="10"
                      vectorEffect="non-scaling-stroke"
                    ></path>
                  </svg>
                </button>
                <button
                  className="h-auto test w-auto p-0 text-white"
                  onClick={() => setShowProgressBar(false)}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    width="24"
                    height="24"
                    role="presentation"
                    focusable="false"
                  >
                    <path
                      d="m17.5 6.5-11 11m11 0-11-11"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeMiterlimit="10"
                      vectorEffect="non-scaling-stroke"
                    ></path>
                  </svg>
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </React.Fragment>
  );
}

export default FileUploadingProgress;
