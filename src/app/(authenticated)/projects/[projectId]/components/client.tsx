"use client";
import { useUploadContext } from "@/context/upload.context";
import { Album } from "@/types/album";
import { Project } from "@/types/project";
import { Icon } from "@iconify/react";
import { useCallback, useEffect, useState } from "react";
import ProjectMediaPage from "./media-page";
import RefineryPage from "./refinery/components";
import Link from "next/link";
import { ChatPage } from "./chat";
import projectsService from "@/services/projects.service";

interface ProjectClientProps {
  project: Project;
  folder: Album;
}
export default function ProjectClient({
  project: initialProject,
  folder: initialFolder,
}: Readonly<ProjectClientProps>) {
  const { setVisible } = useUploadContext();
  const [project, setProject] = useState<Project>(initialProject);
  const [folder, setFolder] = useState<Album>(initialFolder);

  useEffect(() => {
    setVisible(false);
  }, [setVisible]);

  const updateStep = useCallback(
    async (step: "media" | "conversation" | "refinery") => {
      try {
        const updatedProject = await projectsService.updateProject(project.id, {
          step,
        });
        setProject(updatedProject || { ...project, step });
      } catch (error) {
        console.error("Failed to update project step:", error);
        // Optionally add error handling UI feedback here
      }
    },
    [project],
  );

  const goConversationStep = useCallback(
    () => updateStep("conversation"),
    [updateStep],
  );

  return (
    <div className="bg-black h-full">
      <div className="flex flex-col h-full text-white overflow-auto">
        {/* Top Nav / Header */}
        <div className="flex items-center justify-between border-b border-neutral-700 p-6">
          {/* Left side: Breadcrumb + Project Name */}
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

          {/* Right side: Page Title or Action */}
          <div className="text-2xl font-bold">
            {project.step === "media" && "Add Your Media"}
            {project.step === "conversation" && project.name}
            {project.step === "refinery" && project.name}
          </div>
        </div>
        {project.step === "media" && (
          <ProjectMediaPage
            project={project}
            folder={folder}
            setProject={setProject}
            setFolder={setFolder}
            nextStep={goConversationStep}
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
