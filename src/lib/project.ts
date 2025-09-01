import {
  Project,
  ProjectClip,
  ProjectTrack,
  ProjectTrackClip,
} from "@/types/project";
import { SearchMode } from "@/types/search";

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

// Helpers for nested tracks, this is WIP, will likely change once we add NLE UI

export function getVideoTrack(project: Project): ProjectTrack | undefined {
  const tracks = project.project_tracks ?? [];
  if (!tracks.length) return undefined;
  return tracks.find((t) => t.type === "VIDEO") ?? tracks[0];
}

export function clipsFromTrack(track?: ProjectTrack): ProjectClip[] {
  if (!track?.clips?.length) return [];
  return (track.clips as ProjectTrackClip[]).map((c, idx) => ({
    id: c.id ?? -(idx + 1),
    asset_id: (c.asset_id ?? 0) as number, // UI expects defined; 0 will be ignored if asset missing
    start_time: c.start_time,
    end_time: c.end_time,
    position: c.position ?? idx,
    search_mode: (c.search_mode ?? ("visual" as SearchMode)) as SearchMode,
    overview: c.overview,
  }));
}

export function getVideoClips(project: Project): ProjectClip[] {
  const track = getVideoTrack(project);
  const trackClips = clipsFromTrack(track);
  if (trackClips.length) return trackClips;
  // fallback to legacy flat clips if present
  return project.project_clips ?? [];
}

export function withVideoClips(
  project: Project,
  nextClips: ProjectClip[],
): Project {
  const existingTracks = project.project_tracks ?? [];
  const videoTrackIndex = existingTracks.findIndex((t) => t.type === "VIDEO");
  const videoTrack: ProjectTrack =
    videoTrackIndex >= 0
      ? { ...existingTracks[videoTrackIndex] }
      : {
          type: "VIDEO",
          index: 0,
          name: "Video",
          muted: false,
          hidden: false,
          clips: [],
        };

  videoTrack.clips = nextClips.map(
    (c, idx): ProjectTrackClip => ({
      id: c.id > 0 ? c.id : undefined,
      asset_id: c.asset_id,
      position: idx,
      start_time: c.start_time,
      end_time: c.end_time,
      overview: c.overview,
      search_mode: c.search_mode as SearchMode,
      // For now, align track-relative times with absolute times
      track_start_time: c.start_time,
      track_end_time: c.end_time,
    }),
  );

  const newTracks: ProjectTrack[] = [...existingTracks];
  if (videoTrackIndex >= 0) {
    newTracks[videoTrackIndex] = videoTrack;
  } else {
    newTracks.push(videoTrack);
  }

  return {
    ...project,
    project_tracks: newTracks,
  };
}
