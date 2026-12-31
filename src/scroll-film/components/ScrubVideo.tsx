"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type SyntheticEvent } from "react";
import { gsap } from "@/scroll-film/lib/gsap";
import { PHONE_SCRUB_QUERY, filmTiers, prefersTiers, videoSource } from "@/scroll-film/lib/media-loader";
import { useReducedMotion } from "@/scroll-film/lib/hooks";
import { prepareVideo, type PreparedVideo } from "@/scroll-film/lib/prepare-video";
import { getConnection } from "@/scroll-film/lib/connection";
import { canUpgrade, liteIdle, loadLite } from "@/scroll-film/lib/film-tiers";
import { createVideoScrubber } from "@/scroll-film/lib/video-scrubber";

export type ScrubHandle = {
  /** Ask the film to settle on this time (seconds). */
  seek: (t: number) => void;
};

type Props = {
  name: string;
  className?: string;
  style?: CSSProperties;
  position?: string;
  mobilePosition?: string;
  fit?: "cover" | "contain";
};

/**
 * iOS neither loads frames nor paints seeks until an element has been played
 * once, so start and stop each film. It can refuse while the chapter is hidden
 * or in Low Power Mode; callers simply ask again.
 */
function prime(video: HTMLVideoElement | null) {
  if (!video?.hasAttribute("src") || video.dataset.primed || video.dataset.chapterPlayback === "auto") return;
  const source = video.src;
  video.dataset.primed = "pending";
  video.play().then(() => {
    if (video.dataset.chapterPlayback !== "auto") video.pause();
    if (video.src === source) video.dataset.primed = "true";
  }).catch(() => { delete video.dataset.primed; });
}

/**
 * A film scrubbed by scroll. Phones and slow connections scrub a small copy
 * held in memory, so a seek never waits for the network, then fade to a sharper
 * copy if the connection is quick enough to have fetched it. Desktop keeps a
 * single full-quality file.
 */
const VideoRenderer = forwardRef<ScrubHandle, Props>(function VideoRenderer(
  { name, className = "", style, position = "50% 50%", mobilePosition, fit = "cover" },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fullRef = useRef<HTMLVideoElement>(null);
  const target = useRef(0);
  const near = useRef(false);
  const [poster, setPoster] = useState<string | undefined>();
  const [src, setSrc] = useState<string | null>(null);
  const [fullSrc, setFullSrc] = useState<string | null>(null);
  const [pos, setPos] = useState(position);

  useImperativeHandle(
    ref,
    () => ({
      seek: (t: number) => {
        target.current = Math.max(0, t);
      },
    }),
    [],
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const mobile = window.matchMedia("(max-width: 767px)");
    const phone = window.matchMedia(PHONE_SCRUB_QUERY);
    const tiered = prefersTiers();
    let attached = false, disposed = false;
    let prepared: PreparedVideo | undefined;
    let upgraded: PreparedVideo | undefined;
    let request: AbortController | undefined;

    const release = () => {
      request?.abort();
      prepared?.release(); prepared = undefined;
      upgraded?.release(); upgraded = undefined;
      showFull(false);
    };
    // Phones have few video decoders: only the chapter on screen gets a second.
    const showFull = (on: boolean) => {
      if (on && upgraded) return setFullSrc(upgraded.src);
      const full = fullRef.current;
      if (full) { full.pause(); full.removeAttribute("src"); full.load(); }
      setFullSrc(null);
    };
    const local = (blob: Blob): PreparedVideo => {
      const url = URL.createObjectURL(blob);
      return { src: url, release: () => URL.revokeObjectURL(url) };
    };
    const loadTiers = async (signal: AbortSignal) => {
      const tiers = filmTiers(name);
      try {
        const blob = await loadLite(tiers.lite, true);
        if (signal.aborted) return;
        prepared = local(blob);
      } catch {
        if (signal.aborted) return;
        // Let the browser stream and retry the small file by itself.
        prepared = { src: tiers.lite, release: () => {} };
        setSrc(prepared.src);
        return;
      }
      setSrc(prepared.src);
      await liteIdle();
      if (signal.aborted || !canUpgrade(!tiers.poster, getConnection())) return;
      try {
        const response = await fetch(tiers.full, { signal, priority: "low" });
        if (!response.ok) return;
        const blob = await response.blob();
        if (signal.aborted) return;
        upgraded = local(blob);
        showFull(near.current);
      } catch { /* The small film stays in place. */ }
    };
    const load = async () => {
      release();
      const pending = new AbortController(); request = pending;
      if (tiered) return loadTiers(pending.signal);
      try {
        const next = await prepareVideo(videoSource(name), pending.signal);
        if (disposed || pending.signal.aborted) { next.release(); return; }
        prepared = next; setSrc(next.src);
      } catch { /* Unmounted or source changed. */ }
    };
    const showPoster = () => setPoster((tiered && filmTiers(name).poster) || `/media/${name}-poster.jpg`);
    const updateViewport = () => {
      setPos(mobile.matches && mobilePosition ? mobilePosition : position);
      if (attached) { showPoster(); void load(); }
    };
    if (name === "journey") showPoster();
    updateViewport();
    mobile.addEventListener("change", updateViewport);
    phone.addEventListener("change", updateViewport);

    const soon = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || attached) return;
        attached = true;
        showPoster();
        void load();
      },
      { rootMargin: "200% 0px" },
    );
    const visible = new IntersectionObserver(([e]) => {
      near.current = e.isIntersecting;
      showFull(e.isIntersecting);
      if (e.isIntersecting) {
        if (tiered) prime(video);
        // Retry a failed network request when the visitor returns to this scene.
        if (video.error && video.hasAttribute("src")) video.load();
      }
    }, {
      rootMargin: "25% 0px",
    });
    soon.observe(video);
    visible.observe(video);
    const distant = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting || !attached) return;
      attached = false;
      release();
      video.pause(); delete video.dataset.primed; video.removeAttribute("src"); video.load(); setSrc(null);
    }, { rootMargin: "400% 0px" });
    distant.observe(video);

    // Low Power Mode refuses playback until a touch, so ask again on each one.
    const unlock = () => { prime(videoRef.current); prime(fullRef.current); };
    const gestures = tiered ? ["touchstart", "touchend", "click"] : [];
    for (const type of gestures) window.addEventListener(type, unlock, { passive: true });

    return () => {
      disposed = true; release();
      soon.disconnect();
      visible.disconnect();
      distant.disconnect();
      for (const type of gestures) window.removeEventListener(type, unlock);
      mobile.removeEventListener("change", updateViewport);
      phone.removeEventListener("change", updateViewport);
    };
  }, [name, mobilePosition, position]);

  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;
    const fps = name === "yacht-company" ? 30 : 24;
    const scrub = createVideoScrubber(element, fps);
    const tiered = prefersTiers();
    let nextPrime = 0;
    let full: HTMLVideoElement | null = null;
    let scrubFull: ReturnType<typeof createVideoScrubber> | undefined;
    const tick = (seconds: number) => {
      if (fullRef.current !== full) {
        full = fullRef.current;
        scrubFull = full ? createVideoScrubber(full, fps) : undefined;
      }
      const auto = element.dataset.chapterPlayback === "auto";
      // Rail playback runs the base film, so uncover it.
      if (full && auto) full.style.opacity = "0";
      if (auto) return;
      if (!near.current || document.hidden) { if (!element.paused) element.pause(); return; }
      const now = seconds * 1000;
      if (tiered && now > nextPrime) { nextPrime = now + 500; prime(element); prime(full); }
      if (!full || !scrubFull || full.error) { if (full) full.style.opacity = "0"; scrub(target.current, now); return; }
      scrubFull(target.current, now);
      if (full.style.opacity === "1") return;
      // Keep the small film moving until the sharp one shows the same moment.
      scrub(target.current, now);
      if (full.readyState >= 2 && !full.seeking && Math.abs(full.currentTime - element.currentTime) < 1.5 / fps) full.style.opacity = "1";
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); element?.pause(); };
  }, [name]);

  const settle = (event: SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    if (prefersTiers()) { delete video.dataset.primed; prime(video); }
    if (target.current > 0 && !video.seeking) video.currentTime = Math.min(target.current, Math.max(0, video.duration - 0.05));
  };
  const shared = {
    className: `scrub-video ${className}`,
    onLoadedMetadata: settle,
    muted: true,
    crossOrigin: "anonymous",
    playsInline: true,
    "aria-hidden": true,
    tabIndex: -1,
    disablePictureInPicture: true,
  } as const;

  return (
    <>
      <video
        ref={videoRef}
        {...shared}
        style={{ objectFit: fit, objectPosition: pos, ...style }}
        src={src ?? undefined}
        poster={poster}
        preload={src ? "auto" : "none"}
      />
      {fullSrc && (
        <video
          key={fullSrc}
          ref={fullRef}
          {...shared}
          style={{ objectFit: fit, objectPosition: pos, ...style, opacity: 0 }}
          src={fullSrc}
          preload="auto"
        />
      )}
    </>
  );
});

const ScrubVideo = forwardRef<ScrubHandle, Props>(function ScrubVideo(props, ref) {
  const reduced = useReducedMotion();
  if (reduced) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/media/${props.name}-poster.jpg`} alt="" className={props.className} style={{ objectFit: props.fit ?? "cover", objectPosition: props.mobilePosition ?? props.position ?? "50% 50%", ...props.style }} />;
  }
  return <VideoRenderer {...props} ref={ref} />;
});

export default ScrubVideo;
