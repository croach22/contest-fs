"use client";
import { cn, formatDate, formatFileSize } from "@/lib/utils";
import React from "react";

import Image from "next/image";
import { Asset } from "@/types/asset";

import placeholderVideoImage from "../../app/assets/images/PlaceHolder-image.svg";


interface VideoItemProps {
  asset: Asset;
  size: Size;
  children?: React.ReactNode;
  onClick?: () => void;
}

export const sizes = ["small", "medium", "large"] as const;
export type Size = typeof sizes[number];

export default function NewVideoItem({ asset, size, children, onClick }: Readonly<VideoItemProps>) {

  const getWidthAndHeight = () => {
    switch (size) {
      case "small":
        return "w-44 h-44";
      case "medium":
        return "w-56 h-56";
      case "large":
        return "w-64 h-64";
      default:
        return "w-48 h-48";
    }
  }

  const getImageSize = () => {
    switch (size) {
      case "small":
        return "h-28";
      case "medium":
        return "h-36";
      case "large":
        return "h-64";
      default:
        return "h-48";
    }
  }

  
  return (
    <div
      className={cn(`relative shadow-xl`, getWidthAndHeight())}
      onClick={onClick}
    >
      <div
        className={cn(`relative max-w-full w-full rounded-t-md`, getImageSize())}
      >
        <div className="h-full w-full -z-10">
          <Image
            src={
              (asset?.variants?.p1080?.thumbnail_url) ??
              placeholderVideoImage
            }
            alt={asset.display_name ? asset.display_name : asset.filename}
            className="object-cover rounded-t-md"
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
          />
        </div>
        <div className="p-2 bg-[#363636] rounded-b-md text-white">
          <h2 className="font-semibold truncate max-w-[80%] text-base">
            {asset?.display_name ?? asset.filename}
          </h2>
          <div className="flex items-center text-[12px] mt-1 text-[#9B9B9B]">
            <div>{formatDate(asset?.created_time)}</div>
            <div className="mx-2">•</div>
            <div>{formatFileSize(asset?.file_size_bytes)}</div>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}