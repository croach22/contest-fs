import { useSpriteSheets } from "@/hooks/use-sprites";
import { sheetForTime } from "@/utils/trickplay";
import { Asset } from "@/types/asset";
import { ProjectClip } from "@/types/project";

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
  // locate clip + local time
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

  // multi-sheet loader
  const { data: sheets } = useSpriteSheets(
    found?.variants?.hls?.trickplay?.video_url,
  );
  if (!clip || !found || !sheets) return null;

  // pick correct sheet + coordinates
  const { sheet, idx } = sheetForTime(local, sheets);
  const col = idx % sheet.cols;
  const row = Math.floor(idx / sheet.cols);
  const stepX = 100 / (sheet.cols - 1);
  const stepY = 100 / (sheet.rows - 1);
  const isPortrait = sheet.h > sheet.w;

  return (
    <div
      className="absolute inset-0 bg-black w-full"
      style={{
        backgroundImage: `url(${sheet.url})`,
        backgroundSize: `${sheet.cols * 100}% ${sheet.rows * 100}%`,
        backgroundPosition: `${col * stepX}% ${row * stepY}%`,
        backgroundRepeat: "no-repeat",
        height: isPortrait ? "100%" : "31%",
        top: isPortrait ? "0" : "34.5%",
        zIndex: 20,
      }}
    />
  );
}
