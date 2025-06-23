import { ProjectClip } from "@/types/project";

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
