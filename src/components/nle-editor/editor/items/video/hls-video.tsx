import Hls from "hls.js";
import React, { useEffect, useRef } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import type { PlayerRef } from "@remotion/player";

interface HlsVideoProps {
  src: string;
  trimBefore?: number;
  style?: React.CSSProperties;
  muted?: boolean;
  playbackRate?: number;
  crossOrigin?: "anonymous" | "use-credentials";
  className?: string;
  playerRef?: React.RefObject<PlayerRef | null> | null;
}

/**
 * HLS Video component for preview mode.
 * Based on Remotion's HLS example: https://www.remotion.dev/docs/miscellaneous/snippets/hls
 *
 * Note: This only works in preview mode. For rendering, use progressive MP4 URL.
 */
export const HlsVideo: React.FC<HlsVideoProps> = ({
  src,
  trimBefore = 0,
  style,
  muted,
  playbackRate = 1,
  crossOrigin,
  className,
  playerRef,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rafIdRef = useRef<number | null>(null);
  const previousFrameRef = useRef(frame);
  const hasInitialSeekedRef = useRef(false);
  const pauseCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!src) {
      return;
    }

    const video = videoRef.current;
    if (!video) {
      return;
    }

    // Reset initial seek flag when src or trim changes
    hasInitialSeekedRef.current = false;

    // Check if HLS is supported
    if (!Hls.isSupported()) {
      // For browsers with native HLS support (Safari)
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        video.src = src;
        return;
      }
      console.warn("HLS is not supported in this browser");
      return;
    }

    const hls = new Hls({
      startLevel: 4,
      maxBufferLength: 10,
      maxMaxBufferLength: 20,
      enableWorker: true,
      lowLatencyMode: false,
    });

    hlsRef.current = hls;

    hls.on(Hls.Events.MANIFEST_PARSED, () => {
      hls.startLoad();
    });

    // Seek to trim position once media is attached and ready
    hls.on(Hls.Events.BUFFER_APPENDED, () => {
      if (!hasInitialSeekedRef.current && video.readyState >= 1) {
        const initialTime = trimBefore / fps;
        video.currentTime = initialTime;
        hasInitialSeekedRef.current = true;
      }
    });

    hls.on(Hls.Events.ERROR, (event, data) => {
      if (data.fatal) {
        switch (data.type) {
          case Hls.ErrorTypes.NETWORK_ERROR:
            console.error("HLS network error, trying to recover...", data);
            hls.startLoad();
            break;
          case Hls.ErrorTypes.MEDIA_ERROR:
            console.error("HLS media error, trying to recover...", data);
            hls.recoverMediaError();
            break;
          default:
            console.error("HLS fatal error, cannot recover", data);
            hls.destroy();
            break;
        }
      }
    });

    hls.loadSource(src);
    hls.attachMedia(video);

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [src, trimBefore, fps]);

  useEffect(() => {
    if (videoRef.current && playbackRate) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Sync video play/pause state with Remotion player
  useEffect(() => {
    pauseCheckIntervalRef.current = setInterval(() => {
      const video = videoRef.current;
      if (!video) return;

      const isPlayerPlaying = playerRef?.current?.isPlaying() ?? null;

      if (isPlayerPlaying === false && !video.paused) {
        video.pause();
      } else if (isPlayerPlaying === true && video.paused) {
        video.play().catch(() => {
          // Autoplay might be blocked
        });
      }
    }, 100);

    return () => {
      if (pauseCheckIntervalRef.current) {
        clearInterval(pauseCheckIntervalRef.current);
      }
    };
  }, [playerRef]);

  // Synchronize video with Remotion for smooth playback
  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    // Calculate target time
    const targetTime = (frame + trimBefore) / fps / playbackRate;

    // Detect if we're scrubbing or playing sequentially
    const frameDiff = Math.abs(frame - previousFrameRef.current);
    const isSequential = frameDiff <= 1;
    previousFrameRef.current = frame;

    const syncVideo = () => {
      if (!video || video.readyState < 1) {
        return;
      }

      const currentTime = video.currentTime;
      const drift = Math.abs(currentTime - targetTime);

      if (isSequential && drift < 0.5) {
        // Small drift during sequential playback - let it play naturally
        if (video.paused) {
          video.play().catch(() => {
            // Autoplay might be blocked
          });
        }
      } else {
        // Large drift or scrubbing - seek to exact position
        video.currentTime = targetTime;
        if (isSequential && video.paused) {
          video.play().catch(() => {
            // Autoplay might be blocked
          });
        }
      }
    };

    // Cancel previous animation frame
    if (rafIdRef.current) {
      cancelAnimationFrame(rafIdRef.current);
    }

    rafIdRef.current = requestAnimationFrame(syncVideo);

    return () => {
      if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [frame, fps, trimBefore, playbackRate]);

  return (
    <video
      ref={videoRef}
      style={style}
      muted={muted}
      playsInline
      crossOrigin={crossOrigin}
      className={className}
    />
  );
};
