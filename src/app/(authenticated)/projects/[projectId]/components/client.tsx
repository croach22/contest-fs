'use client';
import { useUploadContext } from '@/context/upload.context';
import { Album } from '@/types/album';
import { Project } from '@/types/project';
import { Icon } from '@iconify/react/dist/iconify.js';
import { useState } from "react";
import ProjectMediaPage from './media-page';
import RefineryPage from './refinery/page';
import Link from 'next/link';

interface ProjectPageProps {
  project: Project;
  folder: Album;
}
export default function ProjectPage({ project: initialProject, folder: initialFolder }: Readonly<ProjectPageProps>) {
  const { setVisible } = useUploadContext();
  const [project, setProject] = useState<Project>(initialProject);
  const [folder, setFolder] = useState<Album>(initialFolder);

  const [step, setStep] = useState(0);

  setVisible(false);
    
  return (
    <div className='bg-neutral-900 h-full'>
      <div className="flex flex-col h-full text-white">
        {/* Top Nav / Header */}
        { step !== 1 && (
          <div className="flex items-center justify-between border-b border-neutral-700 p-6">
            {/* Left side: Breadcrumb + Project Name */}
            <div className="flex items-center gap-8">
              <div className='flex items-center gap-2'>
              <Link href={'/projects'} className="text-neutral-400 hover:text-neutral-200">
                My Projects
              </Link>
              <Icon icon="bi:chevron-left" className="text-neutral-400" />
              <span className="font-semibold">
                {project.name}
              </span>
              </div>
              <div className="text-xs items-center text-neutral-500 flex gap-2">
              <Icon icon="bi:cloud" className="text-neutral-400 size-4" />
                Auto saved on DD/MM/YYYY; HH:MM:SS
              </div>
            </div>

            {/* Right side: Page Title or Action */}
            <div className="text-2xl font-bold">
              Add Your Media
            </div>
          </div>
        )}
        { step === 0 && (
          <ProjectMediaPage project={project} folder={folder} setProject={setProject} setFolder={setFolder} nextStep={() => setStep(1)} />
        )}
        { step === 1 && (
          <RefineryPage project={project} setProject={setProject} folder={folder} setFolder={setFolder} />
        )}
      </div>
    </div>
  );
}
