import { Asset } from "./asset";

// Photo data from photos table
export interface Photo {
  id: number;
  variants: Asset["variants"];
  created_time: string;
  filename: string;
  file_size_bytes: number;
}

// Video segment data from video_segments table
export interface VideoSegment {
  id: number;
  photo_id: number;
  start_time: number;
  end_time: number;
  screenplay: string | null;
  title: string | null;
  photos: Photo;
}

// Audio segment data from audio_segments table
export interface AudioSegment {
  id: number;
  photo_id: number;
  start_time: number;
  end_time: number;
  transcript: string | null;
  photos: Photo;
}

// Scene video segment relationship data
export interface SceneVideoSegment {
  video_segments: VideoSegment;
}

// Scene audio segment relationship data
export interface SceneAudioSegment {
  audio_segments: AudioSegment;
}

// Base scene data from project_scenes table (matching your Prisma query)
export interface OutlineScene {
  id: number;
  project_id: number;
  title: string | null;
  position: number;
  scene_video_segments: SceneVideoSegment[];
  scene_audio_segments: SceneAudioSegment[];
}

// API response structure
export interface ProjectScenesResponse {
  projectId: number;
  scenes: {
    outline: OutlineScene[];
  };
}
