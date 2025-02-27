"use client"

import { formatDate } from "@/lib/utils"
import type { Project } from "@/types/project"
import Link from "next/link"

interface ProjectListItemProps {
  project: Project
}

export default function ProjectListItem({ project }: Readonly<ProjectListItemProps>) {
  return (
    <div
      className={`group flex items-center rounded-md w-full bg-neutral-900 hover:bg-neutral-800 transition-colors`}
    >
      <Link href="/projects/[id]" as={`/projects/${project.id}`} className="flex-1 grid grid-cols-12 gap-4 px-6 py-4">
        <div className="col-span-3">
          <h2 className="font-medium text-white text-sm group-hover:text-white/90">{project.name}</h2>
        </div>
        <div className="col-span-5">
          {/* TODO: Figure out what to do with the description */}
          <p className="text-sm text-neutral-300 truncate">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididu...
          </p>
        </div>
        <div className="col-span-2">
          {/* TODO: Figure out what to do with length */}
          <p className="text-sm text-neutral-300">10:12:46</p>
        </div>
        <div className="col-span-2">
          <p className="text-sm text-neutral-300">{formatDate(project?.created_time)}</p>
        </div>
      </Link>
    </div>
  )
}

