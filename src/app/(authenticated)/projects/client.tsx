"use client"

import ProjectCreateModal from "@/components/action-modal/project-create-modal"
import ProjectGridItem from "@/components/project-item/grid-item"
import ProjectListItem from "@/components/project-item/list-item"
import { useAuthContext } from "@/context/auth.context"
import type { Project } from "@/types/project"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { LayoutGrid, List } from "lucide-react"

interface ProjectsPageProps {
  projects: Project[]
}

const ProjectsPageClient = ({ projects: initialProjects }: ProjectsPageProps) => {
  const [projects, setProjects] = useState(initialProjects)
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const { organizationDetails } = useAuthContext()
  const { id: organizationId } = organizationDetails

  return (
    <main className="flex flex-col px-8 py-6 h-screen overflow-y-auto w-full bg-black main-content">
      <div className="flex justify-between items-center mb-9">
        <div className="flex gap-4 items-center">
          <h1 className="text-white lg:text-2xl text-2xl font-medium flex gap-4 items-center">
            My Projects
            <div className="text-base text-neutral-600">
              {`${projects.length ?? 0} total ${projects.length === 1 ? "item" : "items"}`}
            </div>
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1 text-white bg-neutral-700 rounded-full p-1">
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-10 rounded-full ${viewMode === "grid" ? "bg-neutral-800" : ""}`}
              onClick={() => setViewMode("grid")}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-10 rounded-full ${viewMode === "list" ? "bg-neutral-800" : ""}`}
              onClick={() => setViewMode("list")}
            >
              <List className="h-4 w-4" />
            </Button>
          </div>
          <ProjectCreateModal
            organizationId={organizationId}
            onSubmit={(project) => setProjects([...projects, project])}
          />
        </div>
      </div>

      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4 lg:grid-cols-6">
          {projects.map((project) => (
            <ProjectGridItem key={project.id} project={project} />
          ))}
        </div>
      ) : (
        <>
          {/* List Headers */}
          <div className="grid grid-cols-12 gap-4 px-6 py-2 mb-4 text-sm font-medium text-[#9B9B9B] border-b border-[#363636]">
            <div className="col-span-3">NAME</div>
            <div className="col-span-5">DESCRIPTION</div>
            <div className="col-span-2">LENGTH</div>
            <div className="col-span-2">DATE CREATED</div>
          </div>

          {/* List Items */}
          <div className="flex flex-col gap-2">
            {projects.map((project) => (
              <ProjectListItem key={project.id} project={project} />
            ))}
          </div>
        </>
      )}
    </main>
  )
}

export default ProjectsPageClient

