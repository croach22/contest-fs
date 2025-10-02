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
  // New nested track model for NLE
  project_tracks?: ProjectTrack[];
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
  // Nested track model for updates
  project_tracks?: Partial<ProjectTrack>[];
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

// New types for nested tracks
export type ProjectTrackType = "VIDEO" | "AUDIO" | "VOICEOVER" | "EFFECT";

export interface ProjectTrackClip {
  id?: number;
  position: number;
  asset_id?: number;
  start_time: number;
  end_time: number;
  overview?: string;
  search_mode?: SearchMode;
  // Track-relative timing fields as per API DTO
  track_start_time: number;
  track_end_time: number;
}

export interface ProjectTrack {
  id?: number;
  type: ProjectTrackType;
  index: number;
  name?: string;
  muted?: boolean;
  hidden?: boolean;
  clips?: ProjectTrackClip[];
}
