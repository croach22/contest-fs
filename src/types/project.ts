import { Asset } from './asset';

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Project {
  id: number;
  name: string;
  organization_id: string;
  folder_id: number;
  project_assets?: ProjectAsset[];
  project_clips: ProjectClips[];
  created_time: string;
  modified_time: string;
  step: 'media' | 'conversation' | 'refinery';
}

interface ProjectAsset {
  id: number;
  asset_id: number;
  photos?: Asset;
}

interface ProjectClips {
  id: number;
  asset: Asset;
  startTime: number;
  endTime: number;
  order: number;
}
