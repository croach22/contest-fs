import { ProjectStep } from "@/app/(authenticated)/projects/[projectId]/types/project-step";
import { Asset } from "./asset";
import { SearchMode } from "./search";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Project {
  id: number;
  name: string;
  organization_id: string;
  folder_id: number;
  // New: Persisted NLE state
  remotion_metadata?: unknown;
  project_assets?: ProjectAsset[];
  // Legacy flat clips (kept optional for backward compatibility just in case)
  project_clips?: ProjectClip[];
  created_time: string;
  modified_time: string;
  step: ProjectStep;
}

interface ProjectAsset {
  id: number;
  asset_id: number;
  photos?: Asset;
}
export interface UpdateProject {
  id: number;
  name: string;
  organization_id: string;
  folder_id: number;
  // New: Persisted NLE state
  remotion_metadata?: unknown;
  project_assets?: Partial<ProjectAsset>[];
  project_clips?: Partial<ProjectClip>[];
  created_time: string;
  modified_time: string;
  step: ProjectStep;
}

export interface ProjectClip {
  id: number;
  asset_id: number;
  start_time: number;
  end_time: number;
  position: number;
  search_mode: SearchMode;
  overview?: string;
  photos?: Asset;
}
