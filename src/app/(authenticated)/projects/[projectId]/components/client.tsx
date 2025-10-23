"use client";

import { Album } from "@/types/album";
import { Project } from "@/types/project";
import { Icon } from "@iconify/react";
import { useState } from "react";
import ProjectMediaPage from "./media-page";
import RefineryPage from "./refinery";
import Link from "next/link";
import projectsService from "@/services/projects.service";
import { ProjectStep } from "../types/project-step";
import ClikLogo from "@/components/icon/clicklogo";
import { ChevronDown, ChevronLeft } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import useExport from "./refinery/hooks/use-export";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface ProjectClientProps {
  project: Project;
  folder: Album;
}

export default function ProjectClient({
  project: initialProject,
  folder: initialFolder,
}: Readonly<ProjectClientProps>) {
  const [project, setProject] = useState<Project>(initialProject);
  const [folder, setFolder] = useState<Album>(initialFolder);
  const [exportSelectOpen, setExportSelectOpen] = useState(false);
  const {
    downloadUrl,
    progress,
    handleExport,
    cancelExport,
    exportModalOpen,
    setExportModalOpen,
  } = useExport(project);

  const updateStep = async (step: ProjectStep) => {
    try {
      const updatedProject = await projectsService.updateProject(project.id, {
        step,
      });
      setProject(updatedProject || { ...project, step });
    } catch (error) {
      console.error("Failed to update project step:", error);
    }
  };

  return (
    <div className="bg-neutral-900 h-full">
      <div className="flex flex-col h-full text-white overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-700 px-6 py-5">
          {/* Left: Breadcrumb */}
          <Link className="flex items-baseline gap-2" href={"/projects"}>
            <ChevronLeft className="size-5 text-neutral-100" />
            <ClikLogo className="h-7 w-20" />
          </Link>
          {/* Right: Export button and status */}
          <div className="flex items-center gap-3">
            <div className="text-xs items-center text-neutral-500 hidden lg:flex gap-2 ml-8">
              <Icon icon="bi:cloud" className="text-neutral-400 size-4" />
              Auto saved on {new Date(project.modified_time).toLocaleString()}
            </div>
            <h3 className="font-semibold text-white">{project.name}</h3>

            {project.step === "refinery" && (
              <div className="hidden lg:flex flex-col items-start gap-2">
                <DropdownMenu
                  open={exportSelectOpen}
                  onOpenChange={setExportSelectOpen}
                >
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="sm"
                      className="bg-white text-black px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 hover:bg-neutral-100 transition-colors"
                    >
                      <Icon
                        icon="bi:file-earmark-arrow-down"
                        className="size-4"
                      />
                      Export
                      <ChevronDown className="size-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="bg-neutral-900 border-neutral-800 text-white">
                    <DropdownMenuItem
                      className="hover:!bg-neutral-700"
                      onClick={() => {
                        handleExport();
                        setExportSelectOpen(false);
                      }}
                    >
                      MP4
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="hover:!bg-neutral-700"
                      onClick={() => {
                        handleExport("premiere-v1");
                        setExportSelectOpen(false);
                      }}
                    >
                      Premiere XML
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="hover:!bg-neutral-700"
                      onClick={() => {
                        handleExport("davinci-v1");
                        setExportSelectOpen(false);
                      }}
                    >
                      DaVinci Resolve XML
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      className="hover:!bg-neutral-700"
                      onClick={() => {
                        handleExport("fcp-v1");
                        setExportSelectOpen(false);
                      }}
                    >
                      Final Cut Pro XML
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            )}
          </div>
        </div>

        <AlertDialog open={exportModalOpen} onOpenChange={setExportModalOpen}>
          <AlertDialogContent className="bg-neutral-900 text-white max-w-lg mx-auto border-none">
            <AlertDialogHeader>
              <AlertDialogTitle>Exporting project...</AlertDialogTitle>
              <AlertDialogDescription>
                This might take a while depending on the size of your project.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <div className="flex flex-col items-center gap-4 w-full">
                <div className="w-full bg-neutral-800 rounded-full h-2.5">
                  <div
                    className="bg-blue-500 h-2.5 rounded-full transition-all"
                    style={{
                      width: `${progress !== null ? progress : 0}%`,
                    }}
                  ></div>
                </div>
                {!downloadUrl && (
                  <AlertDialogCancel onClick={cancelExport}>
                    Cancel
                  </AlertDialogCancel>
                )}
                {downloadUrl && (
                  <>
                    <span className="text-sm text-neutral-400">
                      Download didn&apos;t start automatically?{" "}
                      <Link
                        className="text-blue-400 hover:underline"
                        href={downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Download
                      </Link>
                    </span>
                    <AlertDialogCancel>Close</AlertDialogCancel>
                  </>
                )}
              </div>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <ProjectMediaPage
          project={project}
          folder={folder}
          setProject={setProject}
          setFolder={setFolder}
          nextStep={() => updateStep("refinery")}
          visible={project.step === "media"}
        />
        {project.step === "refinery" && (
          <RefineryPage
            project={project}
            setProject={setProject}
            folder={folder}
            setFolder={setFolder}
          />
        )}
      </div>
    </div>
  );
}
