/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { formatDate, formatFileSize, formatTime } from "@/lib/utils";
import React, {useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Icon } from "@iconify/react/dist/iconify.js";
import { useDrag } from "react-dnd";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { videoDetailsStore } from "@/store/VideoDetailsStore";
import { Asset } from "@/types/asset";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { albumsFolderStore } from "@/store/AlbumsFolderStore";
import { useToast } from "@/hooks/use-toast";
import FileFolderActionModal from "../fileFolderActionModal";
import SmallLoader from "../loader/smallLoader";
import { videoDetailsHeaderDataStore } from "@/store/VideoDetailsHeaderDataStore";
import placeholderVideoImage from "../../app/assets/images/PlaceHolder-image.svg";
import { downloadVideoStore } from "@/store/DownloadingStore";
import { observer } from "mobx-react-lite";
import { getVideoDetails } from '@/app/api/services/photo';

interface VideoItemProps {
  asset: Asset;
  selectedFileIds: any;
  handleClick: any;
  selectedFolderIds: any;
}

const PROCESSING_STATUSES = ["META_DATA_SAVED", "TRANSCODINGS_SAVED"];
const VideoItem = observer(
  // eslint-disable-next-line react/display-name
  React.forwardRef<HTMLDivElement, VideoItemProps>(
    ({ asset, selectedFileIds, handleClick, selectedFolderIds }, ref) => {
      const [loading, setLoading] = useState(false);
      const [contextMenuOpen, setContextMenuOpen] = useState(false);
      const isDownloading = downloadVideoStore.getIsDownloading(asset.id);
      const downloadProgress = downloadVideoStore.getProgress(asset.id);
      const isSelected = selectedFileIds.includes(asset?.id);
      const router = useRouter();
      const { toast } = useToast();
      const [{ isDragging }, dragRef, preview] = useDrag({
        type: "fileFolderItem",
        item: {
          videos: selectedFileIds.includes(asset?.id)
            ? selectedFileIds
            : [asset?.id],
          folders: selectedFolderIds,
        },
        collect: (monitor) => ({
          isDragging: monitor.isDragging(),
        }),
      });

      const handleNavigate = () => {
        if (asset.upload_status !== "COMPLETED") return;
        router.push(`/dashboard/videoDetails/${asset.id}`);
        videoDetailsStore.setSelectedVideoData(asset);
        videoDetailsHeaderDataStore.setExternalId(asset?.twelve_labs_id);
      };

      const handleDeletePhoto = () => {
        albumsFolderStore.deletePhotoAlbum(
          asset.id,
          "",
          () => {
            albumsFolderStore.fetchSelectedFolderDetails(
              albumsFolderStore.selectedAlbumId ||
                albumsFolderStore.albums[0].id,
            );
          },
          () => {
            toast({
              variant: "destructive",
              title: "Failed",
              description: "You do not have permissions to delete photo",
            });
          },
        );
      };

      // METADATA_SAVED or TRANSCODINGS_SAVED, poll the asset to get the upload status every 30 seconds until it is COMPLETED
      const intervalRef = React.useRef<NodeJS.Timeout | null>(null);
      const handlePolling = () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
        intervalRef.current = setInterval(async () => {
          if (asset.upload_status === "COMPLETED") {
            clearInterval(intervalRef.current!);
          } else if (PROCESSING_STATUSES.includes(asset.upload_status)) {
              await getVideoDetails(asset.id, (response: any) => {
                const polledAsset = response.data;
                  if (albumsFolderStore.selectedAlbumDetails?.[0]) {
                    const updatedPhotos = albumsFolderStore.selectedAlbumDetails[0].photos.map((photo: Asset) =>
                      photo.id === polledAsset.id
                        ? {
                            ...photo,
                            upload_status: polledAsset.upload_status,
                          }
                        : photo,
                    );

                    console.log("Updated Photos", updatedPhotos);
                    
                    albumsFolderStore.setSelectedAlbumDetails([
                      {
                        ...albumsFolderStore.selectedAlbumDetails[0],
                        photos: updatedPhotos,
                      },
                    ])
                  }
                }, () => {
                  console.log('Error polling');
                  clearInterval(intervalRef.current!);
              });
              if (asset.upload_status === "COMPLETED") {
                clearInterval(intervalRef.current!);
              }
          }
        }, 30_000);
      };

      useEffect(() => {
        if (typeof window !== "undefined") {
          const img = new window.Image();
          img.src =
            "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
          preview(img, { captureDraggingState: true });
        }
      }, [preview]);

      useEffect(() => {
        if (PROCESSING_STATUSES.includes(asset.upload_status)) {
          handlePolling();
        }
      }, []);

      const mergedRef = (node: HTMLDivElement | null) => {
        dragRef(node);
        if (typeof ref === "function") {
          ref(node);
        } else if (ref && "current" in ref) {
          ref.current = node;
        }
      };

      const downloadVideo = async () => {
        if (!asset?.variants?.full?.video_url) {
          toast({
            variant: "destructive",
            title: "Download Error",
            description: "The video URL is not available.",
          });
          return;
        }
        downloadVideoStore.setIsDownloading(asset.id, true); // Show the progress outside dropdown
        setLoading(true);

        try {
          const videoUrl = asset?.variants?.full?.video_url;
          const response = await fetch(videoUrl);

          if (!response.ok || !response.body) {
            throw new Error("Failed to fetch the video");
          }

          const contentLength = response.headers.get("content-length");
          if (!contentLength) {
            throw new Error("Content-Length header is missing");
          }

          const totalSize = parseInt(contentLength, 10);
          let loaded = 0;

          const reader = response.body.getReader();
          const chunks: Uint8Array[] = [];
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            if (value) {
              chunks.push(value);
              loaded += value.length;

              // Update progress
              const progress = Math.floor((loaded / totalSize) * 100);
              downloadVideoStore.setProgress(asset.id, progress);
            }
          }

          const blob = new Blob(chunks);
          const url = window.URL.createObjectURL(blob);

          const link = document.createElement("a");
          link.href = url;
          link.download = `${asset.filename}.mp4`;
          document.body.appendChild(link);
          link.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(link);

          toast({
            variant: "default",
            title: "Download Completed",
            description: "The video has been downloaded successfully.",
          });
        } catch (error) {
          toast({
            variant: "destructive",
            title: "Download Failed",
            description: "There was an error downloading the video.",
          });
          console.error("Error downloading the video:", error);
        } finally {
          setLoading(false);
          downloadVideoStore.setIsDownloading(asset.id, false);
          downloadVideoStore.setProgress(asset.id, 0);
        }
      };

      const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        setContextMenuOpen(true);
      };

      return (
        <div
          className={`relative max-w-[212px] h-[207px] max-h-[207px] shadow-xl ${isSelected ? "opacity-60 rounded-md" : ""}  ${
            isDragging && isSelected ? "opacity-50" : ""
          } ${asset.upload_status === "COMPLETED" ? "cursor-pointer" : "cursor-not-allowed"}`}
          onClick={handleClick}
          onDoubleClick={handleNavigate}
          ref={mergedRef}
          onContextMenu={handleContextMenu}
        >
          <div
            className={`relative max-w-[212px] max-h-[150px] h-[150px] w-full rounded-t-md`}
          >
            {asset.id && (
              <div className="absolute right-0 top-2 z-10">
                <DropdownMenu
                  open={contextMenuOpen}
                  onOpenChange={setContextMenuOpen}
                >
                  <DropdownMenuTrigger>
                    <Icon
                      icon="entypo:dots-three-vertical"
                      className="flex-shrink-0 cursor-pointer text-white text-xl font-extrabold"
                    />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="text-white bg-black text-sm">
                    <DropdownMenuItem
                      onClick={handleNavigate}
                      className="hover:!bg-[#393939]"
                    >
                      <Icon
                        icon="ic:baseline-open-in-full"
                        className="text-white"
                      />
                      Open
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={downloadVideo}
                      className="hover:!bg-[#393939]"
                    >
                      <Icon icon="bytesize:download" className="text-white" />
                      {loading ? (
                        <div className="flex items-center gap-2">
                          <SmallLoader />
                          {typeof loading === "number" && (
                            <span>{loading}%</span>
                          )}
                        </div>
                      ) : (
                        "Download"
                      )}
                    </DropdownMenuItem>
                    <FileFolderActionModal
                      folderId={asset?.id}
                      isRenameFolder
                      isRenameFile
                      setContextMenuOpen={setContextMenuOpen}
                    />
                    <DropdownMenuItem asChild>
                      <Dialog>
                        <DialogTrigger className="flex items-center gap-2 px-3 py-2 w-full rounded-md hover:bg-[#393939]">
                          <Icon
                            icon="uiw:delete"
                            className="text-white text-base"
                          />
                          Delete
                        </DialogTrigger>
                        <DialogContent className="max-w-md bg-black text-white rounded-lg p-6 shadow-lg">
                          <DialogHeader>
                            <DialogTitle className="text-lg font-semibold mb-2">
                              Delete
                            </DialogTitle>
                          </DialogHeader>
                          <p className="mb-2 text-white">
                            Are you sure you want to delete this video? This
                            action cannot be undone.
                          </p>
                          <div className="flex justify-end gap-2">
                            <DialogClose asChild>
                              <Button
                                variant="ghost"
                                className="bg-[#393939] text-white rounded-md py-2 hover:bg-[#393939]"
                              >
                                Cancel
                              </Button>
                            </DialogClose>
                            <DialogClose asChild>
                              <Button
                                className="bg-gray-100 text-black rounded-md py-2"
                                onClick={() => handleDeletePhoto()}
                              >
                                Delete
                              </Button>
                            </DialogClose>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
            <div className="h-[150px] w-full -z-10">
              <Image
                src={
                  (asset && asset?.variants?.p1080?.thumbnail_url) ||
                  placeholderVideoImage
                }
                alt={asset.display_name ? asset.display_name : asset.filename}
                className="object-cover rounded-t-md"
                fill
                quality={100}
              />
              {asset?.upload_status !== "COMPLETED" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-neutral-300 z-[10] bg-opacity-50 bg-black gap-2 text-xs">
                  <SmallLoader />
                  <span>
                    {asset.upload_status === "META_DATA_SAVED" && "Transcoding file..."}
                    {asset.upload_status === "TRANSCODINGS_SAVED" && "Indexing file..."}
                    {asset.upload_status === "PENDING" && "Uploading file..."}
                  </span>
                </div>
              )}
              {asset?.variants?.p240?.duration_in_ms && (
                <div className="absolute bottom-[1.6px] right-2 bg-opacity-50 text-white text-sm">
                  {formatTime(asset?.variants?.p240?.duration_in_ms)}
                </div>
              )}
            </div>
            <div className="p-2 bg-[#363636] rounded-b-md text-white">
              <h2 className="font-semibold truncate max-w-[80%] text-base">
                {asset?.display_name || asset.filename}
              </h2>
              <div className="flex items-center text-[12px] mt-1 text-[#9B9B9B]">
                <div>{formatDate(asset?.created_time)}</div>
                <div className="mx-2">•</div>
                <div>{formatFileSize(asset?.file_size_bytes)}</div>
              </div>
            </div>
            {isDownloading && (
              <div className="absolute top-full w-full p-2 bg-gray-800 text-white rounded-md">
                <div className="flex items-center gap-2">
                  <SmallLoader />
                  <span>
                    {downloadProgress !== null
                      ? `Downloading... ${downloadProgress}%`
                      : "Downloading..."}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      );
    },
  ),
)

export default VideoItem;
