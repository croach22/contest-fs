import { useSpriteMeta } from '@/hooks/use-sprites';
import { Asset } from '@/types/asset';
import { ProjectClip } from '@/types/project';

interface KeyframeStillProps {
  clips: ProjectClip[];
  assets: Asset[];
  scrubTime: number;
}
export default function KeyframeStill({
  clips,
  assets,
  scrubTime,
}: Readonly<KeyframeStillProps>) {
  let acc = 0,
    local = 0,
    clip: ProjectClip | null = null;
  for (const c of clips) {
    const d = c.end_time - c.start_time;
    if (acc + d > scrubTime) {
      clip = c;
      local = c.start_time + (scrubTime - acc);
      break;
    }
    acc += d;
  }
  const found = assets.find((a) => a.id === clip?.asset_id);
  const { sprite } = useSpriteMeta(found?.variants?.hls?.trickplay?.video_url);
  if (!clip || !found || !sprite) return null;

  const idx   = Math.floor(local / sprite.interval);
  const col   = idx % sprite.cols;
  const row   = Math.floor(idx / sprite.cols);
  const stepX = 100 / (sprite.cols - 1);
  const stepY = 100 / (sprite.rows - 1);
  const isPortrait = sprite.h > sprite.w;

  return (
    <div
      className="absolute inset-0 bg-black w-full"
      style={{
        backgroundImage:    `url(${sprite.url})`,
        backgroundSize:     `${sprite.cols * 100}% ${sprite.rows * 100}%`,
        backgroundPosition: `${col * stepX}% ${row * stepY}%`,
        backgroundRepeat:   "no-repeat",
        height:             `${isPortrait ? "100%" : "31%"}`,
        top:                `${isPortrait ? "0" : "34.5%"}`,
        zIndex: 20,
      }}
    />
  );
}