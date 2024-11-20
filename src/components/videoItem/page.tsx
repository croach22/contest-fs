import { formatDate, formatTime } from "@/lib/utils";
import React, { memo } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Icon } from "@iconify/react/dist/iconify.js";
import Image from "next/image";

const VideoItem = memo(
  React.forwardRef(({ asset, selectedIds, handleClick }, ref) => {
    const isSelected = selectedIds.includes(asset.file_id);

    return (
      <div
        className={`relative cursor-pointer ${isSelected ? "bg-[#393939] rounded-md" : ""} p-2`}
        onClick={handleClick}
      >
        <div className="relative max-w-[208px] max-h-[150px] h-[150px] w-full rounded-md">
          <Image
            src={asset?.variants?.full?.url}
            alt={asset.filename}
            className="w-full h-full object-cover rounded-md"
            width={100}
            height={100}
          />
          <div className="absolute bottom-[1.6px] right-2 bg-opacity-50 text-white text-sm">
            {formatTime(asset?.variants?.full?.width)}
          </div>
        </div>
        <div className="absolute right-[15px] top-[17px]">
          <DropdownMenu>
            <DropdownMenuTrigger>
              <Icon
                icon="entypo:dots-three-vertical"
                className="flex-shrink-0 cursor-pointer text-white text-xl font-extrabold"
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="text-white bg-black text-sm">
              <DropdownMenuItem>
                <Icon icon="ic:baseline-open-in-full" className="text-white" />
                Open
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon icon="bytesize:download" className="text-white" />{" "}
                Download
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon icon="cil:pencil" /> Rename
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon icon="fluent:delete-20-regular" /> Delete Folder
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="mt-2 flex justify-between items-center">
          <p className="text-white truncate max-w-[70%] text-base">
            {asset.filename}
          </p>
          <p className="text-gray-400 text-xs whitespace-nowrap">
            {formatDate(asset?.created_time)}
          </p>
        </div>
      </div>
    );
  }),
);

export default VideoItem;
