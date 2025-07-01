import type { Asset } from "@/types/asset";
import type { Project, ProjectClip } from "@/types/project";

export enum InsertMode {
  NORMAL = "normal",
  REPLACE = "replace",
  NONE = "none",
  PREVIEW = "preview",
}

export interface TimelineProps {
  project: Project;
  clips: ProjectClip[];
  setClips: (newClips: ProjectClip[]) => void;
  assets: Asset[];
  currentTime: number;
  duration: number;
  onSeek: (time: number) => void;
  playbackState: boolean;
  onClipSelection: (clip: ProjectClip | null) => void;
  setPlaybackState: (state: boolean) => void;
  scrubTime: number | undefined;
  setScrubTime: (t: number | undefined) => void;
}
