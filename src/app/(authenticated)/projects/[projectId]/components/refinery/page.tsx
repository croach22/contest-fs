'use client';
import React, { useMemo, useState } from 'react';
import Timeline from './components/Timeline';
import VideoLibrary from './components/VideoLibrary';
import { Clip } from './types/clip';
import PreviewPlayer from './components/PreviewPlayer';
import { Project } from '@/types/project';
import { Album } from '@/types/album';
import { Asset } from '@/types/asset';

interface RefineryProps {
  project: Project;
  setProject: (project: Project) => void;
  folder: Album;
  setFolder: (folder: Album) => void;
}
export default function RefineryPage({ project, setProject, folder, setFolder }: Readonly<RefineryProps>) {

  // Timeline clips
  const [clips, setClips] = useState<Clip[]>([]);

  const projectAssets = useMemo(() => {
    const folderAssets = folder.photos ?? [];
    const projectAssets = project.project_assets?.map((asset) => asset.photos).filter((v): v is Asset => v !== undefined) ?? [];
    return [...folderAssets, ...projectAssets];
  }, [project.project_assets, folder.photos]);

  return (
    <div className="grid grid-cols-3 max-h-screen w-full bg-neutral-900 text-white p-2">
    <div className="grid grid-rows-2 col-span-2">
      {/* Left panel: video library */}
      <div className="border-r border-gray-300 overflow-y-auto">
        <VideoLibrary
          project={project}
          setProject={setProject}
          folder={folder}
          setFolder={setFolder}
        />
      </div>
      <Timeline
        clips={clips}
        setClips={setClips}
        assets={projectAssets}
      />
      {/* <OutlinePanel messages={messages} sections={sections} onNewOutline={handleNewOutline} /> */}
    </div>
    <div>
      <PreviewPlayer clips={clips} assets={projectAssets} />
    </div>
  </div>
  );
};

