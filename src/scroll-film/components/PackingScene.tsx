"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { gsap } from "@/scroll-film/lib/gsap";
import type { PackingScene as Scene } from "@/scroll-film/lib/packing/scene";

/** Coolmix's live photo-layer and Three.js packing scene, driven by chapter progress. */
export default function PackingScene({ progress, handoff }: { progress: RefObject<number>; handoff: RefObject<number> }) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stage = root.current;
    const webgl = canvas.current;
    if (!stage || !webgl) return;
    let scene: Scene | undefined;
    let cancelled = false;
    let loading = false;
    let visible = false;
    let lastProgress = -1, lastHandoff = -1;
    const touch = window.matchMedia("(pointer: coarse), (max-width: 767px)").matches;
    const render = () => {
      if (!scene || !visible) return;
      if (touch && progress.current === lastProgress && handoff.current === lastHandoff) return;
      lastProgress = progress.current; lastHandoff = handoff.current;
      scene.render(progress.current);
      const bounds = scene.handoffBounds();
      const w = stage.clientWidth, h = stage.clientHeight;
      // Match the pallet top in the replacement truck video's 1920 × 1080 frame.
      // Apply the same centered object-cover crop as the poster and video.
      const cover = Math.max(w / 1920, h / 1080);
      const left = (w - 1920 * cover) / 2 + 347 * cover;
      const top = (h - 1080 * cover) / 2 + 201 * cover;
      const scale = 1227 * cover / Math.max(1, bounds.right - bounds.left);
      const offsetX = left + 1227 * cover / 2 - (bounds.left + bounds.right) / 2 * scale;
      const offsetY = top + 430 * cover / 2 - (bounds.top + bounds.bottom) / 2 * scale;
      const t = handoff.current;
      const eased = t * t * (3 - 2 * t);
      stage.style.transformOrigin = "0 0";
      const zoom = 1 + (scale - 1) * eased;
      stage.style.transform = `matrix(${zoom},0,0,${zoom},${offsetX * eased},${offsetY * eased})`;
    };
    const resize = new ResizeObserver(() => {
      lastProgress = -1;
      scene?.resize();
      render();
    });
    resize.observe(stage);
    const activity = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    }, { rootMargin: "25% 0px" });
    activity.observe(stage);
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting || loading || scene) return;
      loading = true;
      let created: Scene | undefined;
      try {
        const { createPackingScene } = await import("@/scroll-film/lib/packing/scene");
        if (cancelled) return;
        created = await createPackingScene({ hero: stage, stage, canvas: webgl });
        if (cancelled) {
          created.dispose();
          return;
        }
        scene = created;
        scene.render(progress.current);
        setReady(true);
      } catch {
        created?.dispose();
        scene = undefined;
      } finally {
        loading = false;
      }
    }, { rootMargin: "300% 0px" });
    observer.observe(stage);
    gsap.ticker.add(render);
    return () => {
      cancelled = true;
      observer.disconnect();
      activity.disconnect();
      resize.disconnect();
      gsap.ticker.remove(render);
      scene?.dispose();
    };
  }, [progress, handoff]);

  return (
    <div ref={root} className="absolute inset-0" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/media/pack-poster.jpg" alt="" loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full object-cover ${ready ? "invisible" : ""}`} />
      <div className={`absolute inset-0 ${ready ? "" : "invisible"}`}>
        <canvas className="packing-photo-layers absolute inset-0 h-full w-full" />
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      </div>
    </div>
  );
}
