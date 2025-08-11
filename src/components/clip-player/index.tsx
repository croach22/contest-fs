/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import ReactPlayer from "react-player";
import type { ProjectClip } from "@/types/project";
import type { Asset } from "@/types/asset";
import { getAssetUrl } from "@/lib/utils";
import KeyframeStill from "./keyframe-still";

export interface MultiClipPlayerProps {
  clips: ProjectClip[];
  assets: Asset[];
  autoPlay?: boolean;
  onProgress?: (time: number, total: number) => void;
  className?: string;
  scrubTime?: number;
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
  (
    { clips, assets, autoPlay = false, onProgress, className, scrubTime },
    ref,
  ) => {
    // Refs and state
    const mainRef = useRef<ReactPlayer>(null);
    const nextRef = useRef<ReactPlayer>(null);

    const [active, setActive] = useState<"main" | "next">("main");
    const [idx, setIdx] = useState(0);
    const [playing, setPlaying] = useState(autoPlay);
    const [volume, setVolume] = useState(1);
    const [transitioning, setTransitioning] = useState(false);
    const lastTick = useRef(0);

    const total = clips.reduce((s, c) => s + (c.end_time - c.start_time), 0);
    const cur = clips[idx];
    const nxt = clips[idx + 1];

    // Tiny helper: map a clip to its absolute URL
    const clipUrl = (clip?: ProjectClip) =>
      clip ? getAssetUrl(clip.asset_id, assets) : "";

    // Grab the underlying <video> element from ReactPlayer
    const videoFrom = (p: ReactPlayer | null) =>
      p?.getInternalPlayer() as HTMLVideoElement | null;

    const activeEl = useCallback(
      () => videoFrom(active === "main" ? mainRef.current : nextRef.current),
      [active, mainRef.current, nextRef.current],
    );
    const preloadEl = useCallback(
      () => videoFrom(active === "main" ? nextRef.current : mainRef.current),
      [active, mainRef.current, nextRef.current],
    );

    // Imperative API
    useImperativeHandle(
      ref,
      () => ({
        play: () => {
          // restart if at end
          if (lastTick.current >= total - 0.05) {
            setIdx(0);
            const v = activeEl();
            if (v) v.currentTime = clips[0].start_time;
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
          playheadRef.current = sec;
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
          const a = activeEl();
          const b = preloadEl();
          if (a) a.volume = vol;
          if (b) b.volume = vol;
        },
      }),
      [total, activeEl, clips, idx],
    );

    const playheadRef = useRef(0); // global timeline seconds
    const lastTickMsRef = useRef(0); // throttle helper

    useEffect(() => {
      // we only want to run when *structure* changed, not on every tick
      if (!clips.length) return;
      const t = Math.min(playheadRef.current, total - 0.05);
      // reuse the same logic as the imperative seek:
      (() => {
        let acc = 0,
          target = 0,
          tIn = 0;
        for (let i = 0; i < clips.length; i++) {
          const d = clips[i].end_time - clips[i].start_time;
          if (acc + d > t) {
            target = i;
            tIn = clips[i].start_time + (t - acc);
            break;
          }
          acc += d;
        }
        setIdx(target);
        setTimeout(() => {
          const v = activeEl();
          if (v) v.currentTime = tIn;
        }, 0);
      })();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [clips]);

    // Load the first video and preload the next one
    useEffect(() => {
      const curEl = activeEl();
      const preEl = preloadEl();
      if (!curEl) return;

      setTransitioning(true);

      const onCanPlay = () => {
        setTransitioning(false);
        if (playing) curEl.play().catch(console.error);
        curEl.removeEventListener("canplay", onCanPlay);
      };
      curEl.addEventListener("canplay", onCanPlay);

      curEl.currentTime = cur.start_time;
      curEl.volume = volume;

      if (nxt && preEl) {
        preEl.currentTime = nxt.start_time;
        preEl.volume = volume;
      }
    }, [idx, clips, assets, activeEl, preloadEl]);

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
    const doTransition = useCallback(
      (remainingTime: number) => {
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
          curEl.currentTime = cur.end_time;
          curEl.volume = 0;
          curEl.pause();
          curEl.style.opacity = "0";
          nextEl.style.opacity = "1";
          setActive(active === "main" ? "next" : "main");
          setIdx((i) => i + 1);
          setTransitioning(false);
        }, remainingTime * 1000);
      },
      [nxt],
    );

    // Update progress
    const onUpdate = useCallback(() => {
      const v = activeEl();
      if (!v) return;
      if (Date.now() - lastTickMsRef.current < 250) return;
      lastTickMsRef.current = Date.now();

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
      playheadRef.current = t;

      if (nxt && v.currentTime >= cur.end_time - 0.5 && !transitioning) {
        const remainingTime = cur.end_time - v.currentTime;
        doTransition(remainingTime);
      }
    }, [
      activeEl,
      clips,
      idx,
      cur?.start_time,
      cur?.end_time,
      total,
      onProgress,
      playing,
      transitioning,
      nxt,
      doTransition,
    ]);

    useEffect(() => {
      const v = activeEl();
      if (!v) return;
      v.addEventListener("timeupdate", onUpdate);
      return () => v.removeEventListener("timeupdate", onUpdate);
    }, [activeEl, onUpdate]);

    // JSX – only the `url` props are new .................................
    return (
      <div className={className ?? "relative w-full h-full bg-black"}>
        {scrubTime && !playing && (
          <KeyframeStill clips={clips} assets={assets} scrubTime={scrubTime} />
        )}
        <ReactPlayer
          ref={mainRef}
          url={clipUrl(active === "main" ? cur : nxt)}
          playing={false}
          width="100%"
          height="100%"
          className="absolute inset-0 w-full h-full object-contain"
          style={{ opacity: active === "main" ? 1 : 0 }}
          config={{
            file: { attributes: { preload: "auto", crossOrigin: "anonymous" } },
          }}
        />
        <ReactPlayer
          ref={nextRef}
          url={clipUrl(active === "next" ? cur : nxt)}
          playing={false}
          width="100%"
          height="100%"
          className="absolute inset-0 w-full h-full object-contain"
          style={{ opacity: active === "next" ? 1 : 0 }}
          config={{
            file: { attributes: { preload: "auto", crossOrigin: "anonymous" } },
          }}
        />
      </div>
    );
  },
);

MultiClipPlayer.displayName = "MultiClipPlayer";
export default MultiClipPlayer;
