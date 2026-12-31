"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";
import { gsap } from "@/scroll-film/lib/gsap";
import { croppedQuery, filmPoster, prefersProgressive, videoSource } from "@/scroll-film/lib/media-loader";
import { useReducedMotion } from "@/scroll-film/lib/hooks";
import { prepareVideo, type PreparedVideo } from "@/scroll-film/lib/prepare-video";
import { getConnection } from "@/scroll-film/lib/connection";
import { prefetchFilm, reserveConnection, takeFilm } from "@/scroll-film/lib/film-tiers";
import { createVideoScrubber, withinBuffer } from "@/scroll-film/lib/video-scrubber";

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
 * A film scrubbed by scroll, always from its full-quality file. Phones and slow
 * connections download it ahead of its chapter; if the visitor arrives first, it
 * streams and follows the scroll as far as it has downloaded.
 */
const VideoRenderer = forwardRef<ScrubHandle, Props>(function VideoRenderer(
  { name, className = "", style, position = "50% 50%", mobilePosition, fit = "cover" },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const target = useRef(0);
  const near = useRef(false);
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
    const progressive = prefersProgressive();
    let attached = false, disposed = false;
    let prepared: PreparedVideo | undefined;
    let request: AbortController | undefined;

    const release = () => { request?.abort(); prepared?.release(); prepared = undefined; };
    const prepare = async (signal: AbortSignal): Promise<PreparedVideo> => {
      const source = videoSource(name);
      if (!progressive) return prepareVideo(source, signal);
      const blob = await takeFilm(source);
      if (!blob) return { src: source, release: () => {} };
      const url = URL.createObjectURL(blob);
      return { src: url, release: () => URL.revokeObjectURL(url) };
    };
    const load = async () => {
      release();
      const pending = new AbortController(); request = pending;
      try {
        const next = await prepare(pending.signal);
        if (disposed || pending.signal.aborted) { next.release(); return; }
        prepared = next; setSrc(next.src);
      } catch { /* Unmounted or source changed. */ }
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
      { rootMargin: progressive ? "50% 0px" : "200% 0px" },
    );
    const visible = new IntersectionObserver(([e]) => {
      near.current = e.isIntersecting;
      if (e.isIntersecting) {
        // Retry a failed network request when the visitor returns to this scene.
        if (video.error && video.hasAttribute("src")) { primedSources.delete(video); video.load(); }
      }
    }, {
      rootMargin: "25% 0px",
    });
    soon.observe(video);
    visible.observe(video);
    if (progressive && name !== "journey" && !getConnection()?.saveData) ahead.observe(video);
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
    const gestures = progressive ? ["touchstart", "touchend", "click"] : [];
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
    const progressive = prefersProgressive();
    const scrub = createVideoScrubber(element, fps, progressive ? withinBuffer(element, fps) : undefined);
    const paint = watchPaint(element);
    let retry = 250, nextPrime = 0;
    let downloaded = 0, grewAt = 0;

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
        return;
      }
      const now = seconds * 1000;
      scrub(target.current, now);
      if (progressive) { ensurePainted(now); shareConnection(now); }
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); paint.stop(); reserveConnection(element, false); element.pause(); };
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
        if (!video) return;
        if (prefersProgressive()) prime(video);
        else if (target.current > 0 && !video.seeking) video.currentTime = Math.min(target.current, Math.max(0, video.duration - 0.05));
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
