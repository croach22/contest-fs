import React, { useState, useRef } from 'react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { parse, stringify } from 'hls-parser';
import { MasterPlaylist, MediaPlaylist } from 'hls-parser/types';

export default function HlsClipper({
  m3u8Url,
  startTime,
  endTime
}: Readonly<{
  m3u8Url: string;
  startTime: number;
  endTime: number;
}>) {
  const ffmpegRef = useRef<FFmpeg>(new FFmpeg());
  const [isProcessing, setIsProcessing] = useState(false);

  const handleClip = async () => {
    try {
      setIsProcessing(true);

      // 1. Load FFmpeg
      const ffmpeg = ffmpegRef.current;
      await ffmpeg.load({
        coreURL: '/ffmpeg/ffmpeg-core.js',
        wasmURL: '/ffmpeg/ffmpeg-core.wasm',
      });

      // 2. Fetch the remote M3U8
      const resp = await fetch(m3u8Url);
      if (!resp.ok) throw new Error(`Failed to fetch M3U8: ${m3u8Url}`);
      const originalM3U8Text = await resp.text();

      // 3. Parse the manifest using hls-parser
      const parsedManifest = parse(originalM3U8Text);

      let mediaPlaylist: MediaPlaylist;
      if (parsedManifest.isMasterPlaylist && parsedManifest instanceof MasterPlaylist) {
        // If it's a master, pick a variant and parse that sub-playlist.
        throw new Error('Master playlist handling is not implemented in this example.');
      } else {
        mediaPlaylist = parsedManifest as MediaPlaylist;
      }

      // 4. Find the first/last segments that intersect [startTime, endTime]
      let cumTime = 0;
      let firstIndex = -1;
      let lastIndex = -1;

      for (let i = 0; i < mediaPlaylist.segments.length; i++) {
        const seg = mediaPlaylist.segments[i];
        const segStart = cumTime;
        const segEnd = segStart + seg.duration;

        // If this segment intersects [startTime, endTime], mark it
        if (segEnd >= startTime && segStart < endTime) {
          if (firstIndex === -1) firstIndex = i;
          lastIndex = i;
        }

        cumTime = segEnd;
        if (cumTime > endTime) break;
      }

      // If none found, nothing to clip
      if (firstIndex === -1 || lastIndex === -1) {
        throw new Error('No segments intersect the requested time range.');
      }

      // 5. Expand by one segment on each side (if possible)
      if (firstIndex > 0) {
        firstIndex -= 1;
      }
      if (lastIndex < mediaPlaylist.segments.length - 1) {
        lastIndex += 1;
      }

      // 6. Slice the segments array to get the expanded set
      const neededSegments = mediaPlaylist.segments.slice(firstIndex, lastIndex + 1);

      // 7. Fetch these segments and write them to FFmpeg FS
      for (let i = 0; i < neededSegments.length; i++) {
        const seg = neededSegments[i];
        const segUrl = new URL(seg.uri, m3u8Url).href;

        const segResp = await fetch(segUrl);
        if (!segResp.ok) throw new Error(`Failed to fetch segment: ${segUrl}`);
        const segData = new Uint8Array(await segResp.arrayBuffer());

        await ffmpeg.writeFile(`seg${i}.ts`, segData);
      }

      // 8. Build a local playlist that references these segments
      const maxSegDuration = Math.ceil(Math.max(...neededSegments.map(s => s.duration)));

      const clippedMediaPlaylist: MediaPlaylist = {
        isMasterPlaylist: false,
        targetDuration: maxSegDuration,
        segments: neededSegments.map((seg, i) => ({
          ...seg,
          uri: `seg${i}.ts`,
        })),
        endlist: true,
        mediaSequenceBase: 0,
        discontinuitySequenceBase: 0,
        prefetchSegments: [],
        renditionReports: [],
        skip: 0,
        independentSegments: true,
        type: 'playlist',
      };

      const clippedM3U8Text = stringify(clippedMediaPlaylist);

      // 9. Write the new M3U8 into FFmpeg FS
      await ffmpeg.writeFile('clipped.m3u8', new TextEncoder().encode(clippedM3U8Text));

      // 10. Transcode with slow/accurate seeking (ss AFTER -i)
      //     This will decode from the start of "clipped.m3u8" (which includes the prior segment)
      //     and then actually begin the output at 'startTime'.
      //     The extra next segment helps avoid partial data at the end.
      await ffmpeg.exec([
        '-i', 'clipped.m3u8',
        '-ss', String(startTime),
        '-to', String(endTime),
        '-c:v', 'libx264',
        '-c:a', 'aac',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        // You can remove copyts & avoid_negative_ts if they cause issues
        // '-copyts',
        // '-avoid_negative_ts', 'make_zero',
        'output.mp4'
      ]);

      // 11. Read back the output
      const data = await ffmpeg.readFile('output.mp4');
      const blob = new Blob([data], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);

      // Download or show the file:
      const a = document.createElement('a');
      a.href = url;
      a.download = 'clipped.mp4';
      a.click();

    } catch (err) {
      console.error('Error during clipping:', err);
      alert(`Error: ${err}`);
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div>
      <button onClick={handleClip} disabled={isProcessing} className="text-white">
        {isProcessing ? 'Clipping...' : 'Clip HLS'}
      </button>
    </div>
  );
}
