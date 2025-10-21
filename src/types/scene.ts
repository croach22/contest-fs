import { Asset } from "./asset";

export interface Photo {
  id: number;
  variants: Asset["variants"];
  created_time: string;
  filename: string;
  file_size_bytes: number;
  capture_time: string | null;
}

export interface VideoSegment {
  id: number;
  photo_id: number;
  start_time: number;
  end_time: number;
  screenplay: string | null;
  title: string | null;
  photos: Photo;
}

export interface AudioSegment {
  id: number;
  photo_id: number;
  start_time: number;
  end_time: number;
  transcript: string | null;
  photos: Photo;
}

export interface SceneVideoSegment {
  video_segments: VideoSegment;
}

export interface SceneAudioSegment {
  audio_segments: AudioSegment;
}

export interface ProjectScene {
  id: number;
  project_id: number;
  title: string | null;
  position: number;
  scene_video_segments: SceneVideoSegment[];
  scene_audio_segments: SceneAudioSegment[];
}

export interface ProjectScenesResponse {
  projectId: number;
  scenes: ProjectScene[];
}
