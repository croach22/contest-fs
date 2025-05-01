// utils/trickplay.ts
export interface SpriteMeta {
  url: string; // .../tiles_00001.jpg
  cols: number; // TileWidth   (10)
  rows: number; // TileHeight  (10)
  interval: number; // ThumbnailInterval (2 s)
  w: number; // ThumbnailWidth  (320)
  h: number; // ThumbnailHeight (180)
}

/** fetches .../trickplay.m3u8 and extracts the first tile + meta */
export async function loadSpriteMeta(
  imageManifestUrl: string,
): Promise<SpriteMeta> {
  const txt = await fetch(imageManifestUrl).then((r) => r.text());
  const tilesLine = txt.split("\n").find((l) => l.startsWith("#EXT-X-TILES"));
  // #EXT-X-TILES:RESOLUTION=320x180,LAYOUT=10x10,DURATION=2
  const [, res, layout, duration] = RegExp(
    /RESOLUTION=(\d+x\d+),LAYOUT=(\d+x\d+),DURATION=(\d+)/,
  ).exec(tilesLine!)!;
  const [tw, th] = res.split("x").map(Number);
  const [cols, rows] = layout.split("x").map(Number);
  const imgUrl = new URL(
    txt.split("\n").find((l) => !l.startsWith("#"))!,
    imageManifestUrl,
  ).toString();
  return { url: imgUrl, cols, rows, interval: +duration, w: tw, h: th };
}
