"use client";
import { fileDetails } from "@/app/dashboard/homepage/page";
import React, { useState } from "react";

export type PropTypes = {
  allFiles: fileDetails[];
};
function FileUploadingProgress(props: PropTypes) {
  const { allFiles } = props;
  const [showDetails, setShowDetails] = useState<boolean>(true);
  const [currentFilter, setCurrentFilter] = useState<
    "All" | "Completed" | "Skipped" | "Failed"
  >("All");
  const filterButtons = [
    {
      id: 1,
      name: "All uploads",
      filter: "All",
      onClick: () => {
        setCurrentFilter("All");
      },
    },
    {
      id: 2,
      name: "Completed",
      filter: "Completed",
      onClick: () => {
        setCurrentFilter("Completed");
      },
    },
    {
      id: 3,
      name: "Skipped",
      filter: "Skipped",
      onClick: () => {
        setCurrentFilter("Skipped");
      },
    },
    {
      id: 4,
      name: "Failed",
      filter: "Failed",
      onClick: () => {
        setCurrentFilter("Failed");
      },
    },
  ];
  const toggleAccordion = () => {
    setShowDetails(!showDetails);
  };
  return (
    <React.Fragment>
      <div className="fixed right-4 bottom-4 bg-[#1a1918] w-full max-w-[440px] rounded-2xl border border-solid border-[#ffffff24] overflow-hidden">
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
                <button className="h-auto w-auto p-0 text-white">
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
              {/* <div className="flex gap-2 px-4 py-2 items-center">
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
            <div className="flex flex-col text-white flex-1">
              <label className="text-xs mb-1">
                <a href="">pexels-nicole-av…32392-2749481.jpg</a>
              </label>
              <div className="w-full bg-gray-200 mb-1 rounded-full h-1 dark:bg-gray-700">
                <div
                  className="bg-green-600 h-1 rounded-full"
                  style={{
                    width: "45%"
                  }}
                ></div>
              </div>
              <div className="flex w-full gap-2 items-center">
                <span className="bg-[#ffffff1a] text-white uppercase rounded-full text-[10px] font-semibold py-0.5 px-2">
                  JPG
                </span>
                <span className="text-[10px] text-[#bbb5ae]">
                  Uploaded to{" "}
                  <a href="#" className="underline">
                    Wallpapers
                  </a>
                </span>
              </div>
            </div>

            <div className="flex gap-2 items-center">
              <button className="bg-transparent border border-solid border-white bg-white text-black  text-xs  rounded px-2.5 py-0 w-auto">
                Cancel
              </button>
            </div>
          </div> */}
              {allFiles.map((file: fileDetails, index: number) => (
                <div key={index} className="flex gap-2 px-4 py-2 items-center">
                  {/* <svg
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
              </svg> */}
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    height="20"
                    viewBox="0 -960 960 960"
                    width="20px"
                    fill="#bbb5ae"
                  >
                    <path d="M204-318q-22-38-33-78t-11-82q0-134 93-228t227-94h7l-64-64 56-56 160 160-160 160-56-56 64-64h-7q-100 0-170 70.5T240-478q0 26 6 51t18 49l-60 60ZM481-40 321-200l160-160 56 56-64 64h7q100 0 170-70.5T720-482q0-26-6-51t-18-49l60-60q22 38 33 78t11 82q0 134-93 228t-227 94h-7l64 64-56 56Z" />
                  </svg>
                  <div className="flex flex-col text-white flex-1">
                    <label className="text-xs mb-1">
                      <a href="">{file.file.name}</a>
                    </label>
                    <div className="w-full bg-gray-200 mb-1 rounded-full h-1 dark:bg-gray-700">
                      <div
                        className="bg-green-600 h-1 rounded-full"
                        style={{
                          width: file.progress.toString() + "%",
                        }}
                      ></div>
                    </div>
                    <div className="flex w-full gap-2 items-center">
                      <span className="bg-[#ffffff1a] text-white uppercase rounded-full text-[10px] font-semibold py-0.5 px-2">
                        {file.file.name.split(".").pop()}
                      </span>
                      <span className="text-[10px] text-[#bbb5ae]">
                        Uploaded to{" "}
                        <a href="#" className="underline">
                          {"DYNAMIC ALBUM ID HERE"}
                        </a>
                      </span>
                    </div>
                  </div>
                  {
                    file.progress < 100 ?                  <div className="flex gap-2 items-center">
                    <button className="bg-transparent border border-solid border-white bg-white text-black  text-xs  rounded px-2.5 py-0 w-auto">
                      Cancel
                    </button>
                  </div> : null
                  }

                </div>
              ))}
            </div>
          </React.Fragment>
        ) : null}

        <div className="p-2">
          <div className="flex rounded-[8px] overflow-hidden bg-[#378a67] h-14 pr-4">
            <div className="flex gap-2 bg-[#2a7253]">
              <span>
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
              </span>
            </div>
            <div className="flex-1 p-2">
              <span className="text-white text-xs font-semibold">
                Upload successful!
              </span>
              <p className="text-[10px] text-white">{allFiles.filter(f => f.progress > 99.99).length} of {allFiles.length} uploads complete</p>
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
                <button className="h-auto w-auto p-0 text-white">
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
