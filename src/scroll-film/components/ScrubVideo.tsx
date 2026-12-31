"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";
import { gsap } from "@/scroll-film/lib/gsap";
import { croppedQuery, filmPoster, videoSource } from "@/scroll-film/lib/media-loader";
import { useReducedMotion } from "@/scroll-film/lib/hooks";
import { getConnection } from "@/scroll-film/lib/connection";
import { forgetFilm, prefetchFilm, reserveConnection, resumeDownloads, takeFilm } from "@/scroll-film/lib/film-tiers";
import { createStallWatch, createVideoScrubber, withinBuffer } from "@/scroll-film/lib/video-scrubber";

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
  // Pause as soon as playback starts, rather than allowing a visible preview
  // while the play promise waits. Each source needs this only once, but count it
  // only when playback really started: a hidden video can leave play() pending.
  const pause = () => {
    primedSources.set(video, source);
    if (video.dataset.chapterPlayback !== "auto") video.pause();
  };
  video.addEventListener("playing", pause, { once: true });
  video.play().then(pause).catch(() => {}).finally(() => video.removeEventListener("playing", pause));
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
 * A film scrubbed by scroll, always from its full-quality file. It downloads
 * ahead of its chapter; if the visitor arrives first, it streams and follows the
 * scroll as far as it has downloaded. A download that dies is started again.
 */
const VideoRenderer = forwardRef<ScrubHandle, Props>(function VideoRenderer(
  { name, className = "", style, position = "50% 50%", mobilePosition, fit = "cover" },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const target = useRef(0);
  const near = useRef(false);
  const reload = useRef(() => {});
  const [poster, setPoster] = useState<string | undefined>();
  const [src, setSrc] = useState<string | null>(null);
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
    const cropped = window.matchMedia(croppedQuery(name));
    let attached = false, disposed = false;
    let prepared: { src: string; release: () => void } | undefined;
    let request: AbortController | undefined;

    const release = () => { request?.abort(); prepared?.release(); prepared = undefined; };
    const prepare = async () => {
      const source = videoSource(name);
      const blob = await takeFilm(source);
      if (!blob) return { src: source, release: () => {} };
      const url = URL.createObjectURL(blob);
      return { src: url, release: () => URL.revokeObjectURL(url) };
    };
    const load = async () => {
      release();
      const pending = new AbortController(); request = pending;
      try {
        const next = await prepare();
        if (disposed || pending.signal.aborted) { next.release(); return; }
        prepared = next; setSrc(next.src);
        // React skips an unchanged address, but a reload has just cleared it.
        if (video.getAttribute("src") !== next.src) video.src = next.src;
      } catch { /* Unmounted or source changed. */ }
    };
    reload.current = () => {
      if (!attached) return;
      // A film in memory that cannot be played any more is fetched afresh.
      if (video.error && prepared?.src.startsWith("blob:")) forgetFilm(videoSource(name));
      primedSources.delete(video);
      video.removeAttribute("src"); video.load(); setSrc(null);
      void load();
    };
    const showPoster = () => setPoster(filmPoster(name));
    const updateViewport = () => {
      setPos(mobile.matches && mobilePosition ? mobilePosition : position);
      if (attached) { showPoster(); void load(); }
    };
    if (name === "journey") showPoster();
    updateViewport();
    mobile.addEventListener("change", updateViewport);
    cropped.addEventListener("change", updateViewport);

    // Download while the visitor is still in the chapters before this one.
    const ahead = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      ahead.disconnect();
      if (!attached) prefetchFilm(videoSource(name));
    }, { rootMargin: "1200% 0px" });
    const soon = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || attached) return;
        attached = true;
        showPoster();
        void load();
      },
      { rootMargin: "50% 0px" },
    );
    const visible = new IntersectionObserver(([e]) => {
      near.current = e.isIntersecting;
    }, {
      rootMargin: "25% 0px",
    });
    soon.observe(video);
    visible.observe(video);
    if (name !== "journey" && !getConnection()?.saveData) ahead.observe(video);
    const distant = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting || !attached) return;
      attached = false;
      release();
      primedSources.delete(video); // The same address may be loaded again later.
      video.pause(); video.removeAttribute("src"); video.load(); setSrc(null);
    }, { rootMargin: "400% 0px" });
    distant.observe(video);

    // Low Power Mode refuses playback until a touch, so ask again on each one.
    const unlock = () => { if (near.current) prime(video); };
    const gestures = ["touchstart", "touchend", "click"];
    for (const type of gestures) window.addEventListener(type, unlock, { passive: true });

    return () => {
      disposed = true; release();
      ahead.disconnect();
      soon.disconnect();
      visible.disconnect();
      distant.disconnect();
      for (const type of gestures) window.removeEventListener(type, unlock);
      mobile.removeEventListener("change", updateViewport);
      cropped.removeEventListener("change", updateViewport);
    };
  }, [name, mobilePosition, position]);

  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;
    const fps = name === "yacht-company" ? 30 : 24;
    const scrub = createVideoScrubber(element, fps, withinBuffer(element, fps));
    const watch = createStallWatch(element);
    const paint = watchPaint(element);
    let retry = 250, nextPrime = 0;
    let downloaded = 0, grewAt = 0;

    // Browsers may drop a hidden video's picture or its connection. On return,
    // allow it to be started once more and check that its download is alive.
    const resume = () => {
      if (document.hidden) return;
      primedSources.delete(element);
      paint.time = -1; paint.at = -Infinity; retry = 250; nextPrime = 0;
      watch.hurry();
      resumeDownloads();
    };
    document.addEventListener("visibilitychange", resume);
    const restored = (event: PageTransitionEvent) => { if (event.persisted) resume(); };
    window.addEventListener("pageshow", restored);
    window.addEventListener("online", resume);

    /** Ask again, less and less often, until the current frame is on screen. */
    const ensurePainted = (now: number) => {
      const shown = paint.supported ? paint.time : element.currentTime;
      const alive = performance.now() - paint.at < 400 ||
        (element.readyState >= 2 && !element.seeking && Math.abs(shown - element.currentTime) < 1.5 / fps);
      if (alive) { retry = 250; nextPrime = now + retry; return; }
      if (now < nextPrime || getComputedStyle(element).visibility === "hidden") return;
      // Nothing has ever been shown, so starting it again cannot be a visible preview.
      if (paint.supported && paint.time < 0) primedSources.delete(element);
      prime(element);
      nextPrime = now + retry; retry = Math.min(2000, retry * 2);
    };
    /** Hold back other downloads while this film is on screen and still arriving. */
    const shareConnection = (now: number) => {
      const { buffered } = element;
      let total = 0;
      for (let i = 0; i < buffered.length; i++) total += buffered.end(i) - buffered.start(i);
      if (total !== downloaded) { downloaded = total; grewAt = now; }
      const complete = element.duration > 0 && total > element.duration - 0.5;
      reserveConnection(element, element.networkState === element.NETWORK_LOADING && !complete && now - grewAt < 3000);
    };
    const tick = (seconds: number) => {
      if (element.dataset.chapterPlayback === "auto") return;
      if (!near.current || document.hidden) {
        if (!element.paused) element.pause();
        reserveConnection(element, false);
        watch.rest();
        return;
      }
      const now = seconds * 1000;
      scrub(target.current, now);
      ensurePainted(now); shareConnection(now);
      const wanted = Math.min(target.current, element.duration - 1 / fps);
      const shown = element.readyState >= 2 && !element.seeking && Math.abs(element.currentTime - wanted) < 1.5 / fps;
      if (element.hasAttribute("src") && watch.stalled(shown, now)) reload.current();
    };
    gsap.ticker.add(tick);
    return () => {
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("pageshow", restored);
      window.removeEventListener("online", resume);
      watch.stop();
      gsap.ticker.remove(tick); paint.stop(); reserveConnection(element, false); element.pause();
    };
  }, [name]);

  return (
    <video
      ref={videoRef}
      className={`scrub-video ${className}`}
      style={{ objectFit: fit, objectPosition: pos, ...style }}
      src={src ?? undefined}
      poster={poster}
      onLoadedMetadata={() => {
        const video = videoRef.current;
        if (video) prime(video);
      }}
      muted
      crossOrigin="anonymous"
      playsInline
      preload={src ? "auto" : "none"}
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
    />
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
