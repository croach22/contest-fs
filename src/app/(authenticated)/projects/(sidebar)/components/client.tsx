"use client";

import ProjectCreateModal from "@/components/action-modal/project-create-modal";
import ProjectGridItem from "@/components/project-item/grid-item";
import ProjectListItem from "@/components/project-item/list-item";
import type { Project } from "@/types/project";
import { useMemo, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { LayoutGrid, List, ChevronDown } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import type { SortOrder } from "@/enums/sort-order";
import ProjectsEmptyContent from "./empty-content";

interface ProjectsPageProps {
  projects: Project[];
  organizationId: string;
}

const ProjectsPageClient = ({
  projects: initialProjects,
  organizationId,
}: ProjectsPageProps) => {
  const [projects, setProjects] = useState(initialProjects);
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [sortOrder, setSortOrder] = useState<SortOrder>("new");
  const router = useRouter();

  const handleSortChange = (order: SortOrder) => {
    setSortOrder(order);
  };

  const sortedProjects = useMemo(() => {
    return [...projects].sort((a, b) => {
      if (sortOrder === "a-z") {
        return a.name.localeCompare(b.name);
      } else if (sortOrder === "z-a") {
        return b.name.localeCompare(a.name);
      }

      const timeA = Date.parse(a.created_time);
      const timeB = Date.parse(b.created_time);

      return sortOrder === "new" ? timeB - timeA : timeA - timeB;
    });
  }, [projects, sortOrder]);

  const handleProjectCreated = useCallback(
    (project: Project) => {
      router.refresh();
      setProjects((prevProjects) => [...prevProjects, project]);
      router.push(`/projects/${project.id}`);
    },
    [router],
  );

  const handleProjectDuplicated = useCallback(
    (project: Project) => {
      setProjects((prevProjects) => [...prevProjects, project]);
      router.push(`/projects/${project.id}`);
    },
    [router],
  );
  if (projects.length === 0) {
    return <ProjectsEmptyContent organizationId={organizationId} />;
  }
  return (
    <main className="flex flex-col px-8 py-6 h-screen overflow-y-auto w-full bg-neutral-900 main-content">
      <div className="flex flex-col lg:flex-row justify-between lg:items-center mb-9 w-full gap-4 lg:gap-0">
        <div className="flex gap-4 items-center">
          <h1 className="text-white lg:text-2xl text-2xl font-medium flex gap-4 items-center">
            My Projects
            <div className="text-base text-neutral-600">
              {`${projects.length ?? 0} total ${projects.length === 1 ? "item" : "items"}`}
            </div>
          </h1>
        </div>
        <div className="flex flex-col lg:flex-row lg:items-center gap-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="flex items-center gap-2 bg-neutral-800 text-white border-neutral-700"
              >
                Sort By <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="bg-neutral-900 text-white border-neutral-700">
              <DropdownMenuLabel>Sort By</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                onClick={() => handleSortChange("new")}
                checked={sortOrder === "new"}
              >
                Newest to Oldest
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                onClick={() => handleSortChange("old")}
                checked={sortOrder === "old"}
              >
                Oldest to Newest
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                onClick={() => handleSortChange("a-z")}
                checked={sortOrder === "a-z"}
              >
                A-Z
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                onClick={() => handleSortChange("z-a")}
                checked={sortOrder === "z-a"}
              >
                Z-A
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="items-center gap-1 text-white bg-neutral-700 rounded-full p-1 hidden lg:flex">
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-10 rounded-full ${viewMode === "list" ? "bg-neutral-800" : ""}`}
              onClick={() => setViewMode("list")}
            >
              <List className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className={`h-8 w-10 rounded-full ${viewMode === "grid" ? "bg-neutral-800" : ""}`}
              onClick={() => setViewMode("grid")}
            >
              <LayoutGrid className="h-4 w-4" />
            </Button>
          </div>
          <ProjectCreateModal
            organizationId={organizationId}
            onSubmit={handleProjectCreated}
          />
        </div>
      </div>

      {viewMode === "list" ? (
        <>
          {/* List Headers */}
          <div className="hidden lg:grid grid-cols-12 gap-4 px-6 py-2 mb-4 text-sm font-medium text-[#9B9B9B] border-b border-[#363636]">
            <div className="col-span-4">NAME</div>
            <div className="col-span-3">DATE CREATED</div>
            <div className="col-span-3">DATE MODIFIED</div>
          </div>

          {/* List Items */}
          <div className="flex flex-col gap-2">
            {sortedProjects.map((project) => (
              <ProjectListItem
                key={project.id}
                project={project}
                onProjectDeleted={() =>
                  setProjects((prev) => prev.filter((p) => p.id !== project.id))
                }
                onProjectRenamed={(updatedProject) =>
                  setProjects((prev) =>
                    prev.map((p) =>
                      p.id === updatedProject.id ? updatedProject : p,
                    ),
                  )
                }
                onProjectDuplicated={handleProjectDuplicated}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4 lg:grid-cols-6">
          {sortedProjects.map((project) => (
            <ProjectGridItem
              key={project.id}
              project={project}
              onProjectDeleted={() =>
                setProjects((prev) => prev.filter((p) => p.id !== project.id))
              }
              onProjectRenamed={(updatedProject) =>
                setProjects((prev) =>
                  prev.map((p) =>
                    p.id === updatedProject.id ? updatedProject : p,
                  ),
                )
              }
              onProjectDuplicated={handleProjectDuplicated}
            />
          ))}
        </div>
      )}
    </main>
  );
};

export default ProjectsPageClient;
