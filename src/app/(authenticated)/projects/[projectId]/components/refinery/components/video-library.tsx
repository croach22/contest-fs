import React, { FC, useMemo, useState } from "react";
import { useDrag } from "react-dnd";
import { Asset } from "@/types/asset";
import { DRAG_TYPE_LIBRARY_ITEM } from "../types/dnd-types";
import { Project, ProjectClip } from "@/types/project";
import NewVideoItem from "@/components/video-item/video-item";
import FileUploader from "@/components/file-uploader/fileUploader";
import { PlaybackState, PlaybackSource } from "@/enums/playback";
import { Album } from "@/types/album";
import { Icon } from "@iconify/react";
import foldersService from "@/services/folders.service";
import { cn } from "./utility";

interface VideoLibraryProps {
  project: Project;
  setProject: (project: Project) => void;
  folder: Album;
  setFolder: (folder: Album) => void;
  selectedClip: ProjectClip | null;
  onClipSelection: (clip: ProjectClip | null) => void;
  setPlaybackState: (state: PlaybackState) => void;
}

const VideoLibrary: FC<VideoLibraryProps> = ({
  project,
  setProject,
  folder,
  setFolder,
  selectedClip,
  onClipSelection,
  setPlaybackState,
}) => {
  const [searchTerm, setSearchTerm] = useState("");

  // Filter main library
  const filteredVideos = useMemo(() => {
    return [
      ...(project.project_assets
        ?.filter((v) =>
          v.photos?.filename.toLowerCase().includes(searchTerm.toLowerCase()),
        )
        .map((v) => v.photos) ?? []),
      ...(folder.photos?.filter((v) =>
        v.filename.toLowerCase().includes(searchTerm.toLowerCase()),
      ) ?? []),
    ].filter((v) => v);
  }, [project.project_assets, folder.photos, searchTerm]);

  const onUpload = () => {
    setTimeout(() => {
      foldersService.getFolderById(folder.id).then((folder) => {
        if (!folder) return;
        setFolder(folder);
      });
      setProject({ ...project });
    }, 10000); // 10 second timeout to let the file reach the DB
  };

  // Render different content based on tab
  const renderContent = () => {
    return (
      <div className="flex gap-4 flex-wrap">
        {filteredVideos.map(
          (video, index) =>
            video && (
              <LibraryItem
                key={index}
                video={video}
                selectedClip={selectedClip}
                onClipSelection={onClipSelection}
                setPlaybackState={setPlaybackState}
              />
            ),
        )}
        <FileUploader
          folder={folder}
          onUpload={onUpload}
          dialogTrigger={renderFileUploadTrigger}
        />
      </div>
    );
  };

  const renderFileUploadTrigger = (
    <div className="w-44 h-[174px] cursor-pointer border-2 flex flex-col items-center justify-center gap-2 border-dashed border-neutral-300 rounded p-4 hover:bg-neutral-700 bg-neutral-800 text-neutral-200 hover:text-neutral-100 transition-all">
      <Icon icon="icon-park-outline:upload-two" className="text-4xl" />
      <p className="text-lg">Add Media</p>
    </div>
  );

  return (
    <div className="p-4 h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">Your Media</h3>
        <input
          type="text"
          placeholder="What are you looking for?"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-1/3 mb-3 p-2 pl-3 border border-neutral-300 bg-transparent rounded-full text-sm"
        />
      </div>
      {/* Content area */}
      <div className="overflow-y-auto flex-1 segments-scrollbar">
        {renderContent()}
      </div>
    </div>
  );
};

export default VideoLibrary;

/**
 * "My Library" item - the entire asset is used when dropped on the timeline
 */
const LibraryItem: FC<{
  video: Asset;
  selectedClip: ProjectClip | null;
  onClipSelection: (clip: ProjectClip | null) => void;
  setPlaybackState: (playing: PlaybackState) => void;
}> = ({ video, selectedClip, onClipSelection, setPlaybackState }) => {
  const durationMs = video?.variants?.p1080?.duration_in_ms ?? 0;
  const durationSec = durationMs / 1000;

  // Create a DRAG SOURCE
  const [{ isDragging }, dragRef] = useDrag({
    type: DRAG_TYPE_LIBRARY_ITEM,
    item: {
      assetId: video.id,
      // entire clip
      startSec: 0,
      endSec: durationSec,
      durationSec,
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  const opacity = isDragging ? 0.5 : 1;

  const handleClick = () => {
    const selectedClip: ProjectClip = {
      id: video.id,
      asset_id: video.id,
      start_time: 0,
      end_time: durationSec,
      position: 0,
    };
    setPlaybackState({
      source: PlaybackSource.PREVIEW,
      isPlaying: true,
    });
    onClipSelection(selectedClip);
  };

  return (
    <div
      ref={dragRef as unknown as React.RefObject<HTMLDivElement>}
      className={cn(
        "cursor-pointer",
        selectedClip && selectedClip.asset_id === video.id
          ? "outline outline-4 outline-yellow-500 rounded-lg m-1"
          : "",
      )}
      style={{ opacity }}
      onClick={handleClick}
    >
      <NewVideoItem asset={video} size="small" />
    </div>
  );
};
