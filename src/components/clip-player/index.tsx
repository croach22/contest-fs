/* eslint-disable react-hooks/exhaustive-deps */
import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import type { ProjectClip } from "@/types/project";
import type { Asset } from "@/types/asset";
import { getAssetUrl } from "@/lib/utils";

export interface MultiClipPlayerProps {
  clips: ProjectClip[];
  assets: Asset[];
  autoPlay?: boolean;
  onProgress?: (time: number, total: number) => void;
  className?: string;
}

export interface MultiClipPlayerHandle {
  play: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  nextClip: () => void;
  prevClip: () => void;
  setVolume: (volume: number) => void;
}

const MultiClipPlayer = forwardRef<MultiClipPlayerHandle, MultiClipPlayerProps>(
  ({ clips, assets, autoPlay = false, onProgress, className }, ref) => {
    /* ───────── refs / state ───────── */
    const mainRef = useRef<HTMLVideoElement>(null);
    const nextRef = useRef<HTMLVideoElement>(null);

    const [active, setActive] = useState<"main" | "next">("main");
    const [idx, setIdx] = useState(0);
    const [playing, setPlaying] = useState(autoPlay);
    const [volume, setVolume] = useState(1);
    const [transitioning, setTransitioning] = useState(false);
    const lastTick = useRef(0);

    const total = clips.reduce((s, c) => s + (c.end_time - c.start_time), 0);
    const cur = clips[idx];
    const nxt = clips[idx + 1];

    const activeEl = useCallback(
      () => (active === "main" ? mainRef.current : nextRef.current),
      [active],
    );
    const preloadEl = useCallback(
      () => (active === "main" ? nextRef.current : mainRef.current),
      [active],
    );

    // Imperative API
    useImperativeHandle(
      ref,
      () => ({
        play: () => {
          // restart if at end
          if (lastTick.current >= total - 0.05) {
            setIdx(0);
            setTimeout(() => {
              const v = activeEl();
              if (v) v.currentTime = clips[0].start_time;
            }, 0);
          }
          setPlaying(true);
        },
        pause: () => setPlaying(false),
        seek: (sec: number) => {
          if (sec < 0) sec = 0;
          if (sec > total) sec = total;
          let acc = 0;
          let target = 0;
          let tIn = 0;
          for (let i = 0; i < clips.length; i++) {
            const d = clips[i].end_time - clips[i].start_time;
            if (acc + d > sec) {
              target = i;
              tIn = clips[i].start_time + (sec - acc);
              break;
            }
            acc += d;
          }
          setIdx(target);
          setTimeout(() => {
            const v = activeEl();
            if (v) v.currentTime = tIn;
          }, 0);
        },
        nextClip: () => {
          if (idx < clips.length - 1) setIdx(idx + 1);
        },
        prevClip: () => {
          if (idx > 0) setIdx(idx - 1);
        },
        setVolume: (vol: number) => {
          vol = Math.min(Math.max(vol, 0), 1);
          setVolume(vol);
          if (mainRef.current) mainRef.current.volume = vol;
          if (nextRef.current) nextRef.current.volume = vol;
        },
      }),
      [total, activeEl, clips, idx],
    );

    // Load the first video and preload the next one
    useEffect(() => {
      const curEl = activeEl();
      const preEl = preloadEl();
      if (!curEl) return;

      setTransitioning(true);
      const src = getAssetUrl(cur.asset_id, assets);
      if (!src) return;
      const onCanPlay = () => {
        setTransitioning(false);
        if (playing) curEl.play().catch(console.error);
        curEl.removeEventListener("canplay", onCanPlay);
      };
      curEl.addEventListener("canplay", onCanPlay);

      if (curEl.src !== src) {
        curEl.src = src;
        curEl.load();
      }
      curEl.currentTime = cur.start_time;
      curEl.volume = volume;

      if (nxt && preEl) {
        const nSrc = getAssetUrl(nxt.asset_id, assets);
        if (nSrc) {
          preEl.src = nSrc;
          preEl.currentTime = nxt.start_time;
          preEl.volume = volume;
          preEl.load();
        }
      }
    }, [idx, clips, assets, volume, activeEl, preloadEl]);

    // Sync play / pause with external state
    useEffect(() => {
      const v = activeEl();
      if (!v || transitioning) return;
      if (playing) {
        v.play().catch(console.error);
      } else {
        v.pause();
      }
    }, [activeEl, playing, transitioning]);

    // Transition to the next clip
    const doTransition = useCallback(() => {
      if (!nxt) return;
      const curEl = activeEl();
      const nextEl = preloadEl();
      if (!curEl || !nextEl) return;

      setTransitioning(true);
      nextEl.currentTime = nxt.start_time;
      nextEl.volume = volume;

      setTimeout(() => {
        if (playing) {
          nextEl.play().catch(console.error);
        }
        curEl.style.opacity = "0";
        nextEl.style.opacity = "1";
        setActive(active === "main" ? "next" : "main");
        setIdx((i) => i + 1);
        setTransitioning(false);
      }, 300);
    }, [nxt, activeEl, preloadEl, volume]);

    // Update progress
    const onUpdate = useCallback(() => {
      const v = activeEl();
      if (!v) return;
      const now = Date.now();
      if (now - lastTick.current < 250) return;
      lastTick.current = now;

      // compute virtual time
      let t = 0;
      for (let i = 0; i < idx; i++)
        t += clips[i].end_time - clips[i].start_time;
      t += v.currentTime - cur.start_time;
      lastTick.current = t;
      onProgress?.(t, total);

      // reached very end – stop
      if (t >= total - 0.05) {
        if (playing) setPlaying(false);
        v.pause();
        return;
      }

      // near clip end – transition
      if (nxt && v.currentTime >= cur.end_time - 0.5 && !transitioning) {
        doTransition();
      }
    }, [
      activeEl,
      clips,
      idx,
      cur.start_time,
      cur.end_time,
      total,
      onProgress,
      playing,
      transitioning,
      nxt,
      doTransition,
    ]);

    return (
      <div className={className ?? "relative w-full h-full bg-black"}>
        <video
          ref={mainRef}
          className="absolute inset-0 w-full h-full object-contain transition-opacity duration-200"
          style={{ opacity: active === "main" ? 1 : 0 }}
          onTimeUpdate={onUpdate}
        />
        <video
          ref={nextRef}
          className="absolute inset-0 w-full h-full object-contain transition-opacity duration-200"
          style={{ opacity: active === "next" ? 1 : 0 }}
          onTimeUpdate={onUpdate}
        />
      </div>
    );
  },
);

MultiClipPlayer.displayName = "MultiClipPlayer";
export default MultiClipPlayer;
