"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties, type SyntheticEvent } from "react";
import { gsap } from "@/scroll-film/lib/gsap";
import { PHONE_SCRUB_QUERY, filmTiers, prefersTiers, videoSource } from "@/scroll-film/lib/media-loader";
import { useReducedMotion } from "@/scroll-film/lib/hooks";
import { prepareVideo, type PreparedVideo } from "@/scroll-film/lib/prepare-video";
import { getConnection } from "@/scroll-film/lib/connection";
import { ARRIVAL, FULL, FULL_WANTED, LITE, loadFilm } from "@/scroll-film/lib/film-tiers";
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
 * iOS neither loads frames nor paints seeks until an element has been played,
 * so start and stop it. It may refuse or wait while the chapter is hidden or in
 * Low Power Mode; callers ask again until a frame has really been painted.
 */
const primedSources = new WeakMap<HTMLVideoElement, string>();
function prime(video: HTMLVideoElement | null) {
  if (!video?.hasAttribute("src") || !video.paused || video.dataset.chapterPlayback === "auto") return;
  const source = video.getAttribute("src")!;
  if (primedSources.get(video) === source) return;
  primedSources.set(video, source);
  let started = false;
  const pause = () => {
    started = true;
    if (video.dataset.chapterPlayback !== "auto") video.pause();
  };
  // Pause as soon as playback starts, rather than allowing a visible preview
  // while the play promise waits. Prime each source only once.
  video.addEventListener("playing", pause, { once: true });
  video.play().then(() => {
    pause();
  }).catch(() => {
    if (!started && primedSources.get(video) === source) primedSources.delete(video);
  }).finally(() => video.removeEventListener("playing", pause));
}

/** Follow the media time of the frame actually on screen, where supported. */
function watchPaint(video: HTMLVideoElement) {
  const paint = { time: -1, at: -Infinity, supported: "requestVideoFrameCallback" in video, stop: () => {} };
  if (!paint.supported) return paint;
  let handle = 0;
  const next = () => {
    handle = video.requestVideoFrameCallback((_, frame) => { paint.time = frame.mediaTime; paint.at = performance.now(); next(); });
  };
  next();
  paint.stop = () => video.cancelVideoFrameCallback(handle);
  return paint;
}

/**
 * A film scrubbed by scroll. On phones and slow connections every chapter works
 * the same way: a small copy, attached from page opening and held in memory,
 * follows the scroll only until the full-quality film has downloaded. That film
 * then takes over, moving or resting. Desktop keeps a single file.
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
    let upgrade: AbortController | undefined;

    // Phones have few video decoders: only the chapter on screen gets a second.
    const showFull = (on: boolean) => {
      if (on && upgraded) return setFullSrc(upgraded.src);
      const full = fullRef.current;
      if (full) { full.pause(); full.removeAttribute("src"); full.load(); }
      setFullSrc(null);
    };
    const releaseFull = () => {
      upgrade?.abort();
      upgraded?.release(); upgraded = undefined;
      showFull(false);
    };
    const release = () => {
      request?.abort();
      prepared?.release(); prepared = undefined;
      releaseFull();
    };
    const local = (blob: Blob): PreparedVideo => {
      const url = URL.createObjectURL(blob);
      return { src: url, release: () => URL.revokeObjectURL(url) };
    };
    const loadLiteFilm = async (signal: AbortSignal, urgent: boolean) => {
      const { lite } = filmTiers(name);
      try {
        const blob = await loadFilm(lite, urgent ? ARRIVAL : LITE);
        if (signal.aborted) return;
        prepared = local(blob);
      } catch {
        if (signal.aborted) return;
        // Let the browser stream and retry the small file by itself.
        prepared = { src: lite, release: () => {} };
      }
      setSrc(prepared.src);
    };
    const loadFullFilm = async (rank: number) => {
      // Respect an explicit request to save data; everyone else gets full quality.
      if (getConnection()?.saveData) return;
      upgrade?.abort();
      const pending = new AbortController(); upgrade = pending;
      try {
        const blob = await loadFilm(filmTiers(name).full, rank);
        if (pending.signal.aborted) return;
        upgraded = local(blob);
        showFull(near.current);
      } catch { /* The small film stays in place. */ }
    };
    const load = async () => {
      release();
      const pending = new AbortController(); request = pending;
      if (tiered) {
        void loadLiteFilm(pending.signal, attached);
        if (attached) void loadFullFilm(FULL_WANTED);
        return;
      }
      try {
        const next = await prepareVideo(videoSource(name), pending.signal);
        if (disposed || pending.signal.aborted) { next.release(); return; }
        prepared = next; setSrc(next.src);
      } catch { /* Unmounted or source changed. */ }
    };
    const showPoster = () => setPoster((tiered && filmTiers(name).poster) || `/media/${name}-poster.jpg`);
    const updateViewport = () => {
      setPos(mobile.matches && mobilePosition ? mobilePosition : position);
      if (attached || early) { showPoster(); void load(); }
    };
    // Films queue in page order, so each is ready long before its chapter.
    const early = tiered && !getConnection()?.saveData;
    if (name === "journey") showPoster();
    updateViewport();
    mobile.addEventListener("change", updateViewport);
    phone.addEventListener("change", updateViewport);

    const soon = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || attached) return;
        attached = true;
        showPoster();
        if (!early) return void load();
        void loadFilm(filmTiers(name).lite, ARRIVAL).catch(() => {});
        void loadFullFilm(FULL_WANTED);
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
      // Small films stay ready, so scrolling back works like scrolling forward.
      if (early) return releaseFull();
      release();
      video.pause(); video.removeAttribute("src"); video.load(); setSrc(null);
    }, { rootMargin: "400% 0px" });
    distant.observe(video);
    // Start on full quality while the visitor is still in the chapter before.
    const ahead = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      ahead.disconnect();
      if (!getConnection()?.saveData) void loadFilm(filmTiers(name).full, FULL).catch(() => {});
    }, { rootMargin: "800% 0px" });
    if (early) ahead.observe(video);

    // Low Power Mode refuses playback until a touch, so ask again on each one.
    const unlock = () => { prime(videoRef.current); prime(fullRef.current); };
    const gestures = tiered ? ["touchstart", "touchend", "click"] : [];
    for (const type of gestures) window.addEventListener(type, unlock, { passive: true });

    return () => {
      disposed = true; release();
      soon.disconnect();
      visible.disconnect();
      distant.disconnect();
      ahead.disconnect();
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
    const paint = watchPaint(element);
    let retry = 250, nextPrime = 0;
    let full: HTMLVideoElement | null = null;
    let fullPaint: ReturnType<typeof watchPaint> | undefined;
    let scrubFull: ReturnType<typeof createVideoScrubber> | undefined;
    let previous = -1, movedAt = 0, movedFrom = 0, nextFullPrime = 0;
    const showing = (video: HTMLVideoElement, painted: number) =>
      video.readyState >= 2 && !video.seeking && Math.abs(painted - video.currentTime) < 1.5 / fps;

    /** Ask again, less and less often, until the current frame is on screen. */
    const ensurePainted = (now: number) => {
      const alive = performance.now() - paint.at < 400 || showing(element, paint.supported ? paint.time : element.currentTime);
      if (alive) { retry = 250; nextPrime = now + retry; return; }
      if (now < nextPrime || getComputedStyle(element).visibility === "hidden") return;
      prime(element);
      nextPrime = now + retry; retry = Math.min(2000, retry * 2);
    };
    /**
     * Uncover the full film once its frame is painted, then let it follow the
     * scroll alone. If it stops painting while the scroll moves, the small film
     * takes over again until the full one has recovered.
     */
    const runFull = (now: number) => {
      if (fullRef.current !== full) {
        fullPaint?.stop();
        full = fullRef.current;
        fullPaint = full ? watchPaint(full) : undefined;
        scrubFull = full ? createVideoScrubber(full, fps) : undefined;
      }
      if (!full || !fullPaint || !scrubFull) return false;
      if (full.error) { full.style.opacity = "0"; return false; }
      scrubFull(target.current, now);
      const painted = showing(full, fullPaint.supported ? fullPaint.time : full.currentTime);
      if (full.style.opacity === "1") {
        const quiet = performance.now() - Math.max(fullPaint.at, movedFrom);
        if (painted || !fullPaint.supported || quiet < 600) return true;
        full.style.opacity = "0";
      }
      if (painted && Math.abs(full.currentTime - element.currentTime) < 1.5 / fps) full.style.opacity = "1";
      else if (now > nextFullPrime && performance.now() - fullPaint.at > 400) { nextFullPrime = now + 500; prime(full); }
      return full.style.opacity === "1";
    };
    const tick = (seconds: number) => {
      const now = seconds * 1000;
      if (Math.abs(target.current - previous) > 0.5 / fps) {
        // Remember when this movement began: silence before it proves nothing.
        if (now - movedAt > 200) movedFrom = performance.now();
        previous = target.current; movedAt = now;
      }
      if (element.dataset.chapterPlayback === "auto") {
        if (fullRef.current) fullRef.current.style.opacity = "0";
        return;
      }
      if (!near.current || document.hidden) { if (!element.paused) element.pause(); return; }
      if (tiered && runFull(now)) return;
      scrub(target.current, now);
      if (tiered) ensurePainted(now);
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); paint.stop(); fullPaint?.stop(); element?.pause(); };
  }, [name]);

  const settle = (event: SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    if (prefersTiers()) prime(video);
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
