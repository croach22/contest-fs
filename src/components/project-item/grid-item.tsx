"use client"

import { formatDate } from "@/lib/utils"
import type { Project } from "@/types/project"
import Link from "next/link"
import { MoreVertical } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ProjectGridItemProps {
  project: Project
}

export default function ProjectGridItem({ project }: Readonly<ProjectGridItemProps>) {
  return (
    <Link className="group flex flex-col" href="/projects/[id]" as={`/projects/${project.id}`}>
      <div className="p-4 bg-neutral-800 rounded-md text-white flex items-start justify-between group-hover:bg-neutral-700 transition-colors">
        <div className='w-full'>
          <h2 className="font-semibold truncate max-w-[90%] text-base group-hover:text-white/90">{project.name}</h2>
          <p className="text-[12px] mt-1 text-neutral-400">{formatDate(project?.created_time)}</p>
        </div>
        {/* TODO: Figure out the actions for these */}
        <Button variant="ghost" size="icon" className="text-white/70 hover:text-white -mt-2 -mr-2">
          <MoreVertical className="h-4 w-4" />
        </Button>
      </div>
    </Link>
  )
}

