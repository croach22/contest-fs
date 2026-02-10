"use client";
import React, { useEffect, useMemo, useState } from "react";
import type { Project } from "@/types/project";
import type { Album } from "@/types/album";
import type { ProjectScene } from "@/types/scene";
import EditorV2 from "./editor-v2";
import type { V2Tab } from "./top-panel-v2";
import { hydrateRemotionStateWithRemoteUrls } from "./hydrate-remotion";
import type { UndoableState } from "@/components/nle-editor/editor/state/types";
import ProjectMediaPage from "../components/media-page";
import projectsService from "@/services/projects.service";
import { ProjectStep } from "../types/project-step";
import Link from "next/link";
import ClikLogo from "@/components/icon/clicklogo";
import { ChevronLeft } from "lucide-react";

export default function V2Client({
  project: initialProject,
  folder: initialFolder,
  initialScenes,
}: {
  project: Project;
  folder: Album;
  initialScenes: ProjectScene[];
}) {
  const [project, setProject] = useState<Project>(initialProject);
  const [folder, setFolder] = useState<Album>(initialFolder);
  const [scenes, setScenes] = useState<ProjectScene[]>(initialScenes);
  const [bootstrapped, setBootstrapped] = useState(false);
  const [active, setActive] = useState<V2Tab>("assistant");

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

  const encodeToBase64 = (str: string): string => {
    const bytes = new TextEncoder().encode(str);
    const chunkSize = 8192;
    let binary = "";
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const chunk = bytes.slice(i, i + chunkSize);
      binary += String.fromCharCode(...chunk);
    }
    return btoa(binary);
  };

  const stateString = useMemo(() => {
    const raw = project.remotion_metadata as UndoableState | undefined;
    if (!raw) return "";
    try {
      const hydrated = hydrateRemotionStateWithRemoteUrls(project, raw);
      return encodeToBase64(JSON.stringify(hydrated.state));
    } catch {
      return encodeToBase64(JSON.stringify(raw));
    }
  }, [project]);

  useEffect(() => {
    if (stateString) {
      // Load state from URL hash so the editor picks it up
      const current = window.location.hash;
      const next = `#state=${stateString}`;
      if (current !== next) {
        window.location.hash = next;
      }
    }
    setBootstrapped(true);
    // Only run once for the computed stateString on initial render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (project.step === "media") {
    return (
      <div className="bg-neutral-900 h-full">
        <div className="flex flex-col h-full text-white">
          <div className="flex items-center justify-between border-b border-neutral-700 px-6 py-5">
            <Link className="flex items-baseline gap-2" href={"/projects"}>
              <ChevronLeft className="size-5 text-neutral-100" />
              <ClikLogo className="h-7 w-20" />
            </Link>
            <div className="flex items-center gap-3">
              <h3 className="font-semibold text-white">{project.name}</h3>
            </div>
          </div>
          <div className="flex-1 overflow-auto">
            <ProjectMediaPage
              project={project}
              folder={folder}
              setProject={setProject}
              setFolder={setFolder}
              nextStep={() => updateStep("refinery")}
              visible={true}
            />
          </div>
        </div>
      </div>
    );
  }

  return bootstrapped ? (
    <EditorV2
      active={active}
      onChange={setActive}
      folder={folder}
      setFolder={setFolder}
      project={project}
      scenes={scenes}
      setScenes={setScenes}
    />
  ) : null;
}
