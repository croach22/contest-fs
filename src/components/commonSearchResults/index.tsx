/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { Icon } from "@iconify/react/dist/iconify.js";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  formatDate,
  formatFileSize,
  formatTime,
  formatTimeSecond,
} from "@/lib/utils";
import { headerDataStore } from "@/store/HeaderDataStore";
import Loader from "../loader";
import { observer } from "mobx-react-lite";
import placeholderClip from "../../app/assets/images/PlaceHolder-image.svg";
import ConfidenceTag from "../confidence-tag";

const CommonSearchResults = observer(() => {
  const router = useRouter();

  const handleVideoNavigation = (id: number, startTime?: number) => {
    const url = startTime
      ? `/dashboard/videoDetails/${id}?startTime=${startTime}`
      : `/dashboard/videoDetails/${id}`;
    router.push(url);
  };

  return (
    <div>
      {headerDataStore.loading ? (
        <div className="flex justify-center h-screen mt-6">
          <Loader />
        </div>
      ) : (
        <>
          {!headerDataStore.loading &&
            (!headerDataStore?.searchResults?.results ||
              headerDataStore?.searchResults?.results?.length === 0) && (
              <div className="text-center text-white mt-6">
                No data available.
              </div>
            )}
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {headerDataStore.searchResults?.results?.map((item: any) => (
              <div
                className="max-w-[275px] w-full rounded-t-md cursor-pointer"
                onClick={() => handleVideoNavigation(item?.fileId, item?.start)}
                key={item?.externalId}
              >
                <div className="relative max-h-[200px] h-[200px]">
                  <div className="top-2 absolute right-1">
                    <Icon
                      icon="entypo:dots-three-vertical"
                      className="flex-shrink-0 cursor-pointer text-white text-xl font-extrabold"
                    />
                  </div>
                  <Image
                    src={
                      item?.variants?.p1080?.thumbnail_url ||
                      item?.thumbnailUrl ||
                      placeholderClip
                    }
                    alt={item?.externalId}
                    className="max-h-[200px] object-cover rounded-t-md"
                    fill
                    quality={100}
                  />
                  <div className="flex justify-between absolute bottom-2 w-full px-2">
                    {headerDataStore.clipVideoToggle === "video" && (
                      <div className="bg-opacity-50 text-white text-sm">
                        {item?.clips?.length || 0} clips spotted
                      </div>
                    )}
                    <div className="bg-opacity-50 text-white text-sm">
                      {item?.variants?.p720?.duration_in_ms
                        ? formatTime(item?.variants?.p720?.duration_in_ms)
                        : `${formatTimeSecond(item?.start)} : ${formatTimeSecond(item?.end)}`}
                    </div>
                  </div>
                </div>
                <div className="pt-3 pb-2.5 px-2.5 bg-[#363636] rounded-b-md text-white">
                  <h2 className="font-semibold truncate max-w-[80%] text-base">
                    {item?.display_name ? item?.display_name : item.filename}
                  </h2>
                  <div className="flex items-center flex-wrap gap-1 md:text-[12px] text-[10px] mt-1 text-[#9B9B9B]">
                    <span>{formatDate(item?.created_time)}</span>
                    <span>•</span>
                    <span>{formatFileSize(item?.fileSizeBytes)}</span>
                    {headerDataStore.clipVideoToggle === "clip" ? (
                      <>
                        <span className="hidden mx-1 md:block">•</span>
                        <ConfidenceTag confidence={item?.confidence} />
                      </>
                    ) : (
                      <>
                        <span className="hidden mx-1 md:block">•</span>
                        <ConfidenceTag
                          confidence={
                            item?.clips?.length
                              ? item.clips.reduce((highest: "low" | "medium" | "high", clip: any) => {
                                  if (clip.confidence === "high") return "high";
                                  if (clip.confidence === "medium" && highest !== "high") return "medium";
                                  return highest;
                                }, "low")
                              : "low"
                          }
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
});

export default CommonSearchResults;
