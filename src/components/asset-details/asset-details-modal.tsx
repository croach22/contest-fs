"use client";

import { useEffect, useMemo, useState } from "react";
import ReactPlayer from "react-player";
import Image from "next/image";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Asset } from "@/types/asset";
import assetsService from "@/services/assets.service";
import { formatDate, formatFileSize, formatTime } from "@/lib/utils";
import {
  getAssetDurationSeconds,
  getAssetMediaKind,
  getPreferredMediaUrl,
  getPreferredThumbnailUrl,
} from "@/lib/media-asset";
import { ImageIcon, Music2Icon, X } from "lucide-react";
import Loader from "@/components/loader";

interface AssetDetailsModalProps {
  assetId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const getTranscript = (asset: Asset | null): string => {
  if (!asset?.transcription) return "";
  const transcript =
    asset.transcription.transcripts?.[0]?.transcript ??
    asset.transcription.audio_segments?.[0]?.transcript ??
    "";
  return transcript;
};

export default function AssetDetailsModal({
  assetId,
  open,
  onOpenChange,
}: Readonly<AssetDetailsModalProps>) {
  const [asset, setAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || assetId == null) return;

    setLoading(true);
    assetsService
      .getAssetById(assetId)
      .then((response) => {
        setAsset(response ?? null);
      })
      .catch((error) => {
        console.error("Failed to load asset details", error);
        setAsset(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [assetId, open]);

  const mediaKind = useMemo(() => {
    return getAssetMediaKind(asset?.file_type, asset?.variants);
  }, [asset?.file_type, asset?.variants]);

  const mediaUrl = useMemo(() => {
    if (!asset) return null;
    return getPreferredMediaUrl(
      asset.variants,
      mediaKind === "unknown" ? "video" : mediaKind,
    );
  }, [asset, mediaKind]);

  const thumbnailUrl = useMemo(() => {
    if (!asset) return null;
    return getPreferredThumbnailUrl(asset.variants);
  }, [asset]);

  const durationInSeconds = useMemo(() => {
    return getAssetDurationSeconds(asset);
  }, [asset]);
  const shouldShowDuration = mediaKind === "video" || mediaKind === "audio";

  const transcriptText = useMemo(() => getTranscript(asset), [asset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-neutral-950 border-neutral-800 text-white max-w-3xl p-0 overflow-hidden">
        <DialogClose asChild>
          <button
            type="button"
            className="absolute right-3 top-3 z-20 rounded-full bg-black/40 p-1 text-neutral-200 hover:bg-black/70 hover:text-white"
            aria-label="Close asset details"
          >
            <X className="size-4" />
          </button>
        </DialogClose>
        <DialogHeader className="px-6 py-4 border-b border-neutral-800">
          <DialogTitle className="text-base md:text-lg">
            {asset?.display_name ?? asset?.filename ?? "Asset details"}
          </DialogTitle>
          <DialogDescription className="text-neutral-400">
            View info and metadata for this asset.
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex h-[400px] items-center justify-center">
            <Loader />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr] gap-0">
            <div className="border-b md:border-b-0 md:border-r border-neutral-800 p-4">
              <div className="relative aspect-video rounded-md overflow-hidden bg-neutral-900">
                {mediaKind === "video" && mediaUrl ? (
                  <ReactPlayer
                    url={mediaUrl}
                    controls={true}
                    width="100%"
                    height="100%"
                    className="absolute inset-0"
                  />
                ) : mediaKind === "audio" ? (
                  <div className="h-full w-full flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-neutral-800 to-neutral-950 p-4">
                    <Music2Icon className="size-8 text-white" />
                    {mediaUrl ? (
                      <audio controls className="w-full" src={mediaUrl} />
                    ) : (
                      <p className="text-sm text-neutral-400">
                        No audio preview
                      </p>
                    )}
                  </div>
                ) : thumbnailUrl ? (
                  <Image
                    src={thumbnailUrl}
                    alt={
                      asset?.display_name ?? asset?.filename ?? "asset image"
                    }
                    fill
                    className="h-full w-full object-contain"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center">
                    <ImageIcon className="size-8 text-neutral-300" />
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-md border border-neutral-800 bg-neutral-900 p-3">
                  <p className="text-xs uppercase tracking-wide text-neutral-400">
                    Type
                  </p>
                  <p className="mt-1 text-white capitalize">{mediaKind}</p>
                </div>
                <div className="rounded-md border border-neutral-800 bg-neutral-900 p-3">
                  <p className="text-xs uppercase tracking-wide text-neutral-400">
                    Size
                  </p>
                  <p className="mt-1 text-white">
                    {asset ? formatFileSize(asset.file_size_bytes) : "-"}
                  </p>
                </div>
                <div className="rounded-md border border-neutral-800 bg-neutral-900 p-3">
                  <p className="text-xs uppercase tracking-wide text-neutral-400">
                    Created
                  </p>
                  <p className="mt-1 text-white">
                    {asset ? formatDate(asset.created_time) : "-"}
                  </p>
                </div>
                {shouldShowDuration ? (
                  <div className="rounded-md border border-neutral-800 bg-neutral-900 p-3">
                    <p className="text-xs uppercase tracking-wide text-neutral-400">
                      Duration
                    </p>
                    <p className="mt-1 text-white">
                      {durationInSeconds > 0
                        ? formatTime(durationInSeconds * 1000)
                        : "-"}
                    </p>
                  </div>
                ) : null}
              </div>

              <div className="rounded-md border border-neutral-800 bg-neutral-900 p-3">
                <p className="text-xs uppercase tracking-wide text-neutral-400">
                  File Name
                </p>
                <p className="mt-1 text-sm text-white break-all">
                  {asset?.filename ?? "-"}
                </p>
              </div>

              <div className="rounded-md border border-neutral-800 bg-neutral-900 p-3">
                <p className="text-xs uppercase tracking-wide text-neutral-400">
                  Status
                </p>
                <p className="mt-1 text-sm text-white">
                  {asset?.upload_status ?? "UNKNOWN"}
                </p>
              </div>

              {transcriptText ? (
                <div className="rounded-md border border-neutral-800 bg-neutral-900 p-3">
                  <p className="text-xs uppercase tracking-wide text-neutral-400">
                    Transcript
                  </p>
                  <p className="mt-1 max-h-28 overflow-y-auto text-sm text-neutral-200 segments-scrollbar">
                    {transcriptText}
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
