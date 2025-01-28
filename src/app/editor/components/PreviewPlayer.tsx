import React, {
  FC,
  useRef,
  useEffect,
  useState,
  useCallback
} from 'react';
import ReactPlayer from 'react-player';
import { Asset } from '@/types/asset';
import { Clip } from '../types/clip';

/** 
 * Returns the HLS URL from an asset or a fallback if missing. 
 */
function getAssetUrl(assetId: number, assets: Asset[]): string {
  const found = assets.find((a) => a.id === assetId);
  return found?.variants?.hls?.full?.video_url ?? '';
}

interface PreviewPlayerProps {
  clips: Clip[];
  assets: Asset[];
}

const PreviewPlayer: FC<PreviewPlayerProps> = ({ clips, assets }) => {
  // ReactPlayer instance and the underlying HTMLVideoElement
  const playerRef = useRef<ReactPlayer>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  // Canvas for displaying frames
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Current clip index and playing state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  // requestAnimationFrame ID (for cleanup)
  const rafRef = useRef<number | null>(null);

  // Current clip
  const currentClip = clips[currentIndex];
  const currentClipUrl = currentClip
    ? getAssetUrl(currentClip.assetId, assets)
    : null;

  // When the clip list changes, reset
  useEffect(() => {
    setCurrentIndex(0);
    setPlaying(false);
  }, [clips]);

  // -- DRAW LOOP -- //
  const drawFrame = useCallback(() => {
    // Only draw if we're in "playing" state
    if (playing && videoElRef.current && canvasRef.current) {
      const video = videoElRef.current;
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Clear
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        // Draw with aspect ratio
        drawWithAspectRatio(video, canvas, ctx);
      }
    }
    rafRef.current = requestAnimationFrame(drawFrame);
  }, [playing]);

  // Start/stop the draw loop whenever playing changes or clip index changes
  useEffect(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(drawFrame);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [drawFrame, currentIndex, playing]);

  // -- EVENT HANDLERS -- //
  // Called by ReactPlayer once it can provide an internal player
  const handleReady = () => {
    if (!playerRef.current) return;
    const internalPlayer = playerRef.current.getInternalPlayer() as HTMLVideoElement;
    videoElRef.current = internalPlayer;

    // Seek to clip.start
    if (currentClip) {
      internalPlayer.currentTime = currentClip.start;
    }

    // If we were already "playing," resume
    if (playing) {
      internalPlayer.play().catch((err) => {
        // Some browsers block play() without user gesture
        console.warn('Play blocked:', err);
      });
    }
  };

  // Called every time a new clip actually starts
  const handleStart = () => {
    // Ensure we always seek to clip.start
    if (playerRef.current && currentClip) {
      playerRef.current.seekTo(currentClip.start, 'seconds');
    }
  };

  // Called as playback progresses
  const handleProgress = (state: { playedSeconds: number }) => {
    if (!currentClip) return;
    const localDuration = currentClip.end - currentClip.start;
    if (state.playedSeconds >= localDuration) {
      // Next clip
      nextClip();
    }
  };

  // Called if the actual media ends
  const handleEnded = () => {
    nextClip();
  };

  // Move to the next clip or stop
  const nextClip = () => {
    if (currentIndex < clips.length - 1) {
      setCurrentIndex(currentIndex + 1);
      // Remain in "playing" mode for continuous playback
    } else {
      // No more clips
      setPlaying(false);
    }
  };

  // -- If no valid clip remains, show "no timeline" --
  if (!currentClipUrl || currentIndex >= clips.length) {
    return (
      <div className="p-4">
        <h3 className="text-lg font-semibold mb-2">Preview</h3>
        <p>No timeline or finished playback.</p>
      </div>
    );
  }

  // Unique key ensures ReactPlayer re-initializes on new clip
  const clipKey = `${currentIndex}-${currentClip.assetId}`;

  // -- RENDER --
  return (
    <div className="p-4">
      <h3 className="text-lg font-semibold mb-2">Preview</h3>

      {/* 
        Hidden ReactPlayer for HLS 
        We pass playing={playing} so it will pause/play accordingly.
      */}
      <ReactPlayer
        key={clipKey}
        ref={playerRef}
        url={currentClipUrl}
        playing={playing}
        width={0}
        height={0}
        controls={false}
        onReady={handleReady}
        onStart={handleStart}
        onProgress={handleProgress}
        onEnded={handleEnded}
        config={{
          file: {
            forceHLS: true, // Force using hls.js
            forceVideo: true,
          },
        }}
      />

      {/* 
        Canvas: visible "video"
        We'll let you define any default size. 
        The 'drawWithAspectRatio' function letterboxes the video frames.
      */}
      <canvas
        ref={canvasRef}
        width={640}
        height={360}
        style={{ border: '1px solid #ccc', maxWidth: '100%' }}
      />

      {/* Play/Pause + Info */}
      <div className="mt-2">
        <button
          onClick={() => setPlaying(!playing)}
          className="px-3 py-1 bg-blue-500 text-white rounded"
        >
          {playing ? 'Pause' : 'Play'}
        </button>
        <span className="ml-3 text-sm text-gray-600">
          Clip {currentIndex + 1} of {clips.length} (
          {currentClip.start}s to {currentClip.end}s)
        </span>
      </div>
    </div>
  );
};

export default PreviewPlayer;

/**
 * Draw the video onto canvas without stretching. 
 * We center it (letterbox/pillarbox) if the aspect ratios differ.
 */
function drawWithAspectRatio(
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D
) {
  const videoW = video.videoWidth;
  const videoH = video.videoHeight;
  if (!videoW || !videoH) return; // Not ready?

  const canvasW = canvas.width;
  const canvasH = canvas.height;

  const videoRatio = videoW / videoH;
  const canvasRatio = canvasW / canvasH;

  if (videoRatio > canvasRatio) {
    // Fill width, letterbox top/bottom
    const newHeight = canvasW / videoRatio;
    const offsetY = (canvasH - newHeight) / 2;
    ctx.drawImage(video, 0, offsetY, canvasW, newHeight);
  } else {
    // Fill height, pillarbox left/right
    const newWidth = canvasH * videoRatio;
    const offsetX = (canvasW - newWidth) / 2;
    ctx.drawImage(video, offsetX, 0, newWidth, canvasH);
  }
}
