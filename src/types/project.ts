import { Asset } from "./asset";

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Project {
  id: number;
  name: string;
  organization_id: string;
  folder_id: number;
  project_assets?: ProjectAsset[];
  project_clips: ProjectClip[];
  created_time: string;
  modified_time: string;
  step: "media" | "conversation" | "refinery";
}

interface ProjectAsset {
  id: number;
  asset_id: number;
  photos?: Asset;
}

export interface ProjectClip {
  id: number;
  asset_id: number;
  start_time: number;
  end_time: number;
  position: number;
  overview?: string;
}

export interface UpdateProject {
  id: number;
  name: string;
  organization_id: string;
  folder_id: number;
  project_assets: Partial<ProjectAsset>[];
  project_clips: Partial<ProjectClip>[];
  created_time: string;
  modified_time: string;
  step: "media" | "conversation" | "refinery";
}

export interface ProjectClip {
  id: number;
  asset_id: number;
  start_time: number;
  end_time: number;
  position: number;
  overview?: string;
  photos?: Asset;
}
