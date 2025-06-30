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

export const getSecondInterval = (zoom: number): number => {
  // exact zoom stops (UI only moves in 25 % steps)
  switch (zoom) {
    case 25:
      return 5; // 1 label every 5 seconds
    case 50:
      return 3;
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
  const nice = [0.1, 0.2, 0.25, 0.33, 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15];
  return nice.reduce(
    (best, n) => (Math.abs(n - raw) < Math.abs(best - raw) ? n : best),
    nice[0],
  );
};
