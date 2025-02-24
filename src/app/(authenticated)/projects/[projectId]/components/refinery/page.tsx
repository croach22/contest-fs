'use client';
import React, { useMemo, useState } from 'react';
import Timeline from './components/timeline';
import VideoLibrary from './components/video-library';
import { Clip } from './types/clip';
import PreviewPlayer from './components/preview-player';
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
    <div className="grid grid-rows-2 h-full w-full bg-neutral-900 text-white p-2 border-l border-neutral-500">
    <div className="grid grid-cols-2">
      <div className="border-r border-neutral-500 overflow-y-auto">
        <VideoLibrary
          project={project}
          setProject={setProject}
          folder={folder}
          setFolder={setFolder}
        />
      </div>
      <PreviewPlayer clips={clips} assets={projectAssets} />
    </div>
    <Timeline
      clips={clips}
      setClips={setClips}
      assets={projectAssets}
    />
    <div>
    </div>
  </div>
  );
};

