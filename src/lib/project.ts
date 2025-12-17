import { Project, ProjectClip } from "@/types/project";

export function indexAndOffset(
  t: number,
  clips: ProjectClip[],
): { idx: number; offset: number } {
  let acc = 0;
  for (let i = 0; i < clips.length; i++) {
    const d = clips[i].end_time - clips[i].start_time;
    if (t < acc + d || (i === clips.length - 1 && t === acc + d)) {
      return { idx: i, offset: t - acc };
    }
    acc += d;
  }
  return { idx: -1, offset: 0 };
}

export const getSecondInterval = (zoom: number): number => {
  // exact zoom stops (UI only moves in 25 % steps)
  switch (zoom) {
    case 75:
      return 2.5;
    case 100:
      return 1; // 1 label every 2 seconds
    case 125:
      return 1.5; // 1 label every 1.5 seconds
    case 150:
      return 1.25; // 1 label every 1.25 seconds
    case 175:
      return 1; // 1 label every 1 second
    case 200:
      return 0.833; // 1 label every 0.833 seconds
    case 225:
      return 0.714; // 1 label every 0.714 seconds
    case 250:
      return 0.6; // 1 label every 0.6 seconds
    case 275:
      return 0.5; // 1 label every 0.5 seconds
    case 300:
      return 0.4; // 1 label every 0.4 seconds
    default:
      return 0.5;
  }
};

export const chooseNiceInterval = (raw: number): number => {
  if (raw <= 0 || Number.isNaN(raw)) return 1;

  const NICE_STEPS = [1, 2, 2.5, 5, 10] as const;

  const exponent = Math.floor(Math.log10(raw));
  const scale = 10 ** exponent;

  for (const step of NICE_STEPS) {
    const candidate = step * scale;
    if (candidate >= raw) return candidate;
  }

  return 10 * scale;
};

export function getVideoClips(project: Project): ProjectClip[] {
  return project.project_clips ?? [];
}

export function withVideoClips(
  project: Project,
  nextClips: ProjectClip[],
): Project {
  const positionedClips = nextClips.map((clip, idx) => ({
    ...clip,
    position: idx,
  }));

  return {
    ...project,
    project_clips: positionedClips,
  };
}
