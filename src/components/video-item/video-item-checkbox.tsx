"use client";
import { cn } from "@/lib/utils";
import React from "react";

import { Asset } from "@/types/asset";

import NewVideoItem, { Size } from "./video-item";
import { Icon } from "@iconify/react";

interface VideoItemProps {
  asset: Asset;
  size: Size;
  status: "checked" | "unchecked" | "indeterminate";
  onClick?: React.MouseEventHandler<HTMLDivElement>;
}

export default function VideoItemCheckbox({
  asset,
  size,
  onClick,
  status,
}: Readonly<VideoItemProps>) {
  return (
    <NewVideoItem asset={asset} size={size} onClick={onClick}>
      <div
        className={cn(
          "absolute top-2 right-2 flex items-center justify-center z-30 size-6 rounded-md",
          status === "checked" ? "bg-green-400" : "bg-white",
          status === "unchecked" && "border border-neutral-500",
          onClick && "cursor-pointer",
        )}
      >
        {status === "checked" && (
          <Icon icon="bi:check" className="text-white size-4" />
        )}
        {status === "indeterminate" && (
          <Icon icon="bi:arrow-repeat" className="text-neutral-500 size-4" />
        )}
      </div>
    </NewVideoItem>
  );
}
