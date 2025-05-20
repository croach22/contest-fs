// utils/trickplay.ts
export interface SpriteSheet {
  url: string; // tiles_00001.jpg, tiles_00002.jpg …
  cols: number;
  rows: number;
  interval: number; // seconds between thumbs
  w: number;
  h: number;
  start: number; // first second covered by this sheet
  end: number; // last  second (non-inclusive)
}

export async function loadSpriteSheets(
  manifestUrl: string,
): Promise<SpriteSheet[]> {
  const txt = await fetch(manifestUrl).then((r) => r.text());
  const lines = txt.trim().split("\n");

  const sheets: SpriteSheet[] = [];
  let cur: Partial<SpriteSheet & { duration: number }> = {};
  
  for (const l of lines) {
    if (l.startsWith("#EXT-X-TILES")) {
      const [, res, layout, dur] = RegExp(
        /RESOLUTION=(\d+x\d+),LAYOUT=(\d+x\d+),DURATION=(\d+)/,
      ).exec(l)!;

      const actualDuration = +dur > 1 ? +dur : +dur / 2;
      const [w, h] = res.split("x").map(Number);
      const [cols, rows] = layout.split("x").map(Number);
      cur = {
        w,
        h,
        cols,
        rows,
        interval: actualDuration,
        duration: cols * rows * actualDuration,
      };
    } else if (!l.startsWith("#") && l.trim()) {
      const url = new URL(l, manifestUrl).toString();
      const start = sheets.length ? sheets.at(-1)!.end : 0;
      const end = start + (cur.duration ?? 0);
      sheets.push({ ...(cur as SpriteSheet), url, start, end });
    }
  }
  return sheets;
}

/* given t (s) → correct sheet + localIndex */
export function sheetForTime(t: number, sheets: SpriteSheet[]) {
  const s = sheets.find((s) => t >= s.start && t < s.end) ?? sheets.at(-1)!;
  const local = t - s.start;
  const idx = Math.floor(local / s.interval);
  return { sheet: s, idx };
}
