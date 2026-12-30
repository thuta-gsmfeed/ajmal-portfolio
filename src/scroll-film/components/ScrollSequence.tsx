"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, type CSSProperties } from "react";
import type { ScrubHandle } from "./ScrubVideo";

type Manifest = { fps: number; count: number; offsets: number[] };
type Props = { name: string; className?: string; style?: CSSProperties; position: string; fit: "cover" | "contain" };

/** Keep compressed frames, but only a small window of decoded bitmaps in memory. */
const ScrollSequence = forwardRef<ScrubHandle, Props>(function ScrollSequence({ name, className, style, position, fit }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const target = useRef(0);
  useImperativeHandle(ref, () => ({ seek: time => { target.current = Math.max(0, time); } }), []);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d", { alpha: false });
    if (!element || !context) return;
    const base = `/media/sequences/${name}`;
    let manifest: Manifest | undefined;
    let controller: AbortController | undefined;
    let disposed = false, near = false, approaching = false, decoding = false;
    let frame = 0, drawn = -1, generation = 0;
    let previous = 0, direction = 1;
    const blobs = new Map<number, Blob>();
    const bitmaps = new Map<number, ImageBitmap>();
    const [px, py] = position.split(" ").map(value => parseFloat(value) / 100);
    const index = () => manifest ? Math.min(manifest.count - 1, Math.round(target.current * manifest.fps)) : 0;
    const clearBitmaps = () => { bitmaps.forEach(bitmap => bitmap.close()); bitmaps.clear(); };
    const decode = async () => {
      if (decoding || !manifest || !near) return;
      const current = index();
      if (current !== previous) { direction = Math.sign(current - previous); previous = current; }
      const wanted = [current, current + direction, current - direction].find(candidate => candidate >= 0 && candidate < manifest!.count && !bitmaps.has(candidate) && blobs.has(candidate));
      if (wanted === undefined) return;
      decoding = true;
      const version = generation;
      try {
        const bitmap = await createImageBitmap(blobs.get(wanted)!);
        if (disposed || !near || version !== generation) { bitmap.close(); return; }
        bitmaps.set(wanted, bitmap);
        // LRU eviction bounds decoded memory, including portrait Journey frames.
        while (bitmaps.size > 12) {
          const oldest = bitmaps.keys().next().value!;
          bitmaps.get(oldest)?.close(); bitmaps.delete(oldest);
        }
      } catch { /* Keep the poster or last good frame on decode failure. */ }
      finally { decoding = false; }
    };
    const draw = () => {
      frame = 0;
      if (disposed || !near || document.hidden) return;
      const wanted = index();
      // A fast fling may advance again while decode is pending. Paint the closest
      // decoded frame rather than waiting forever for an exact moving target.
      let available = wanted;
      if (!bitmaps.has(wanted) && bitmaps.size) {
        available = [...bitmaps.keys()].reduce((best, candidate) => Math.abs(candidate - wanted) < Math.abs(best - wanted) ? candidate : best);
      }
      const bitmap = bitmaps.get(available);
      if (bitmap && available !== drawn) {
        const width = element.clientWidth, height = element.clientHeight;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const w = Math.round(width * dpr), h = Math.round(height * dpr);
        if (w && h) {
          if (element.width !== w || element.height !== h) { element.width = w; element.height = h; }
          const scale = (fit === "cover" ? Math.max : Math.min)(w / bitmap.width, h / bitmap.height);
          const dw = bitmap.width * scale, dh = bitmap.height * scale;
          context.fillStyle = "#000"; context.fillRect(0, 0, w, h);
          context.drawImage(bitmap, (w - dw) * px, (h - dh) * py, dw, dh);
          element.style.opacity = "1";
          element.dataset.frame = String(available);
          drawn = available;
          bitmaps.delete(available); bitmaps.set(available, bitmap);
        }
      }
      void decode();
      frame = requestAnimationFrame(draw);
    };
    const wake = () => { if (!frame && near && !document.hidden) frame = requestAnimationFrame(draw); };
    const load = async () => {
      if (controller || disposed) return;
      controller = new AbortController();
      const signal = controller.signal;
      try {
        const response = await fetch(`${base}/manifest.json`, { signal });
        if (!response.ok) throw new Error("Sequence unavailable");
        manifest = await response.json() as Manifest;
        if (signal.aborted) return;
        // Transfer compressed WebPs together; decode only the current frame window.
        const packResponse = await fetch(`${base}/frames.bin`, { signal });
        if (!packResponse.ok) throw new Error("Sequence unavailable");
        const pack = await packResponse.blob();
        if (signal.aborted) return;
        for (let i = 0; i < manifest.count; i++) {
          blobs.set(i, pack.slice(manifest.offsets[i], manifest.offsets[i + 1], "image/webp"));
        }
      } catch { /* Poster remains visible if offline; retry on the next approach. */ }
    };
    const soon = new IntersectionObserver(([entry]) => {
      approaching = entry.isIntersecting;
      if (approaching) void load();
      else {
        controller?.abort(); controller = undefined; generation++;
        blobs.clear(); clearBitmaps(); manifest = undefined; drawn = -1;
        element.style.opacity = "0";
      }
    }, { rootMargin: "100% 0px" });
    const active = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      if (near) wake();
      else { cancelAnimationFrame(frame); frame = 0; generation++; clearBitmaps(); drawn = -1; }
    }, { rootMargin: "25% 0px" });
    const resize = new ResizeObserver(() => { drawn = -1; wake(); });
    const visibility = () => { if (document.hidden) { cancelAnimationFrame(frame); frame = 0; } else wake(); };
    soon.observe(element); active.observe(element); resize.observe(element);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      disposed = true; controller?.abort(); cancelAnimationFrame(frame);
      soon.disconnect(); active.disconnect(); resize.disconnect();
      document.removeEventListener("visibilitychange", visibility);
      blobs.clear(); clearBitmaps();
    };
  }, [name, position, fit]);

  return <div className={className} style={style} aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`/media/${name}-poster.jpg`} alt="" decoding="async" loading={name === "journey" ? "eager" : "lazy"} className="absolute inset-0 h-full w-full" style={{ objectFit: fit, objectPosition: position }} />
    <canvas ref={canvas} data-sequence={name} className="absolute inset-0 h-full w-full opacity-0" />
  </div>;
});

export default ScrollSequence;
