/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { formatDate } from "@/lib/utils";
import React from "react";

import Image from "next/image";
import placeholderVideoImage from "../../app/assets/images/PlaceHolder-image.svg";
import { Project } from '@/types/project';
import Link from 'next/link';

interface ProjectGridItemProps {
  project: Project;
}

export default function ProjectGridItem({ project }: Readonly<ProjectGridItemProps>) {
  return (
    <Link className='flex flex-col' href='/projects/[id]' as={`/projects/${project.id}`}>
      <div className="h-[150px] w-full -z-10 relative">
        <Image
          src={placeholderVideoImage}
          alt={project.name}
          className="object-cover rounded-t-md"
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
        />
      </div>
      <div className="p-2 bg-[#363636] rounded-b-md text-white">
        <h2 className="font-semibold truncate max-w-[80%] text-base">
          {project.name}
        </h2>
        <p className='text-[12px] mt-1 text-[#9B9B9B]'>{formatDate(project?.created_time)}</p>
      </div>
    </Link>
)
}
