"use client";

import { Album } from "@/types/album";
import { Project } from "@/types/project";
import { Icon } from "@iconify/react";
import { useEffect, useRef, useState } from "react";
import ProjectMediaPage from "./media-page";
import RefineryPage from "./refinery/components";
import Link from "next/link";
import { ChatPage } from "./chat";
import projectsService from "@/services/projects.service";
import exportService from "@/services/export.service";
import { toast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { ProjectStep } from "../types/project-step";
import { useRouter } from 'next/navigation';

interface ProjectClientProps {
  project: Project;
  folder: Album;
  step?: ProjectStep;
}

export default function ProjectClient({
  project: initialProject,
  folder: initialFolder,
  step,
}: Readonly<ProjectClientProps>) {
  const router = useRouter();
  const [project, setProject] = useState<Project>(initialProject);
  const [folder, setFolder] = useState<Album>(initialFolder);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const exportInterval = useRef<NodeJS.Timeout | null>(null);

  const updateStep = async (step: ProjectStep) => {
    try {
      const updatedProject = await projectsService.updateProject(project.id, {
        step,
      });
      setProject(updatedProject || { ...project, step });
    } catch (error) {
      console.error("Failed to update project step:", error);
    }
  }

  useEffect(() => {
      router.replace(`/projects/${project.id}/${project.step}`);
  }, [step, project.step]);

  useEffect(() => {
    // timeout 5 seconds to let the autosave complete
    setTimeout(() => {
      setDownloadUrl(null);
      setProgress(null);
      setIsExporting(false);
      exportInterval.current = null;
    }, 5000);
  }, [project.project_clips]);

  const handleExport = async () => {
    setIsExporting(true);
    setProgress(0);
    setDownloadUrl(null);

    try {
      const exportId = await exportService.startExport({
        projectId: project.id,
        format: "mp4",
        quality: "high",
      });

      exportInterval.current = setInterval(async () => {
        try {
          const status = await exportService.getExportStatus(exportId);
          setProgress(status.progress);

          if (status.status === "completed" && status.downloadUrl) {
            clearInterval(exportInterval.current!);
            setDownloadUrl(status.downloadUrl);
            // download file directly
            const a = document.createElement("a");
            a.href = status.downloadUrl;
            a.target = "_blank";
            a.rel = "noopener noreferrer";
            a.style.display = "none";
            a.download = `${project.name}.mp4`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            toast({
              title: "Export completed",
              description: "Your project has been exported successfully.",
            });
            setIsExporting(false);
          } else if (status.status === "failed") {
            clearInterval(exportInterval.current!);
            setIsExporting(false);
            toast({
              title: "Export failed",
              description: "There was an error exporting your project.",
            });
          }
        } catch (err) {
          clearInterval(exportInterval.current!);
          setIsExporting(false);
          toast({
            title: "Export status check failed",
            description: "There was an error checking the export status.",
          });
          console.error(
            `Failed to check export status: ${err instanceof Error ? err.message : "Unknown error"}`,
          );
        }
      }, 3000);
    } catch (error) {
      console.error("Error on init export:", error);
      toast({
        title: "Export initialization failed",
        description: "There was an error initializing the export.",
      });
      setIsExporting(false);
    }
  };

  return (
    <div className="bg-neutral-900 h-full">
      <div className="flex flex-col h-full text-white overflow-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-700 px-7 py-5">
          {/* Left: Breadcrumb */}
          <div className="flex items-center gap-2">
            {project.step === "media" ? (
              <>
                <Link
                  href={"/projects"}
                  className="text-neutral-400 hover:text-neutral-200"
                >
                  My Projects
                </Link>
                <Icon icon="bi:chevron-left" className="text-neutral-400" />
                <span className="font-semibold">{project.name}</span>
              </>
            ) : project.step === "conversation" ? (
              <>
                <button
                  onClick={() => updateStep("media")}
                  className="text-neutral-400 hover:text-neutral-200"
                >
                  Add Your Media
                </button>
                <Icon icon="bi:chevron-left" className="text-neutral-400" />
                <span className="font-semibold">Create Your Outline</span>
              </>
            ) : (
              <>
                <button
                  onClick={() => updateStep("conversation")}
                  className="text-neutral-400 hover:text-neutral-200"
                >
                  Outline
                </button>
                <Icon icon="bi:chevron-left" className="text-neutral-400" />
                <span className="font-semibold">Refine Your Outline</span>
                <div className="text-xs items-center text-neutral-500 flex gap-2 ml-8">
                  <Icon icon="bi:cloud" className="text-neutral-400 size-4" />
                  Auto saved on{" "}
                  {new Date(project.modified_time).toLocaleString()}
                </div>
              </>
            )}
          </div>

          {/* Right: Export button and status */}
          <div className="flex items-center gap-3">
            <div className="font-semibold text-white">{project.name}</div>

            {project.step === "refinery" && (
              <div className="flex flex-col items-start gap-2">
                {!isExporting && !downloadUrl && (
                  <Button
                    size="sm"
                    className="bg-white text-black px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 hover:bg-neutral-100 transition-colors"
                    onClick={handleExport}
                  >
                    <Icon
                      icon="bi:file-earmark-arrow-down"
                      className="size-4"
                    />
                    Export
                  </Button>
                )}

                {isExporting && (
                  <span className="text-xs text-gray-400">
                    {progress !== null
                      ? `Processing: ${progress}%`
                      : "Preparing export..."}
                  </span>
                )}

                {downloadUrl && (
                  <a
                    href={downloadUrl}
                    download
                    className="bg-white text-black px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-1 hover:bg-neutral-100 transition-colors"
                  >
                    <Icon icon="bi:download" className="size-4" />
                    Download
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        {project.step === "media" && (
          <ProjectMediaPage
            project={project}
            folder={folder}
            setProject={setProject}
            setFolder={setFolder}
            nextStep={() => updateStep("conversation")}
          />
        )}
        {project.step === "conversation" && (
          <ChatPage
            project={project}
            setProject={setProject}
            nextStep={() => updateStep("refinery")}
            folder={folder}
          />
        )}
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
