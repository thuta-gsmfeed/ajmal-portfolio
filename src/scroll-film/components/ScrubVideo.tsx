"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";
import { gsap } from "@/scroll-film/lib/gsap";
import { PHONE_SCRUB_QUERY, videoSource } from "@/scroll-film/lib/media-loader";
import { useReducedMotion } from "@/scroll-film/lib/hooks";
import { prepareVideo, type PreparedVideo } from "@/scroll-film/lib/prepare-video";
import { getConnection, preferSmallVideo } from "@/scroll-film/lib/connection";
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
 * A film scrubbed by scroll. The browser can buffer or request byte ranges
 * when seeking. Frequent keyframes keep the eased playhead responsive.
 */
const VideoRenderer = forwardRef<ScrubHandle, Props>(function VideoRenderer(
  { name, className = "", style, position = "50% 50%", mobilePosition, fit = "cover" },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const target = useRef(0);
  const near = useRef(false);
  const [showPoster, setShowPoster] = useState(name === "journey");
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
    const phone = window.matchMedia(PHONE_SCRUB_QUERY);
    const progressive = window.matchMedia("(pointer: coarse)").matches || preferSmallVideo(getConnection());
    let sourceLoaded = false;
    let prepared: PreparedVideo | undefined;
    let request: AbortController | undefined;
    let disposed = false;
    const load = async () => {
      request?.abort();
      const pending = new AbortController(); request = pending;
      try {
        const next = await prepareVideo(videoSource(name), pending.signal, { progressive });
        if (disposed || pending.signal.aborted) { next.release(); return; }
        prepared?.release(); prepared = next; setSrc(next.src);
      } catch { /* Unmounted or source changed. */ }
    };
    const updateViewport = () => {
      setPos(mobile.matches && mobilePosition ? mobilePosition : position);
      if (sourceLoaded) void load();
    };
    updateViewport();
    mobile.addEventListener("change", updateViewport);
    phone.addEventListener("change", updateViewport);

    const soon = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (sourceLoaded) return;
          setShowPoster(true);
          sourceLoaded = true;
          void load();
        }
      },
      { rootMargin: "200% 0px" },
    );
    const visible = new IntersectionObserver(([e]) => {
      near.current = e.isIntersecting;
      if (e.isIntersecting) {
        // Retry a failed network request when the visitor returns to this scene.
        if (video.error && video.hasAttribute("src")) video.load();
      }
    }, {
      rootMargin: "25% 0px",
    });
    soon.observe(video);
    visible.observe(video);
    const distant = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting || !sourceLoaded) return;
      sourceLoaded = false;
      request?.abort(); prepared?.release(); prepared = undefined;
      video.pause(); video.removeAttribute("src"); video.load(); setSrc(null);
    }, { rootMargin: "400% 0px" });
    distant.observe(video);

    // iOS only paints seeked frames after the element has been played once.
    const unlock = () => {
      if (!near.current || !video.hasAttribute("src")) return;
      window.removeEventListener("touchstart", unlock);
      video.play().then(() => video.pause()).catch(() => {});
    };
    window.addEventListener("touchstart", unlock, { passive: true });

    return () => {
      disposed = true; request?.abort(); prepared?.release();
      soon.disconnect();
      visible.disconnect();
      distant.disconnect();
      window.removeEventListener("touchstart", unlock);
      mobile.removeEventListener("change", updateViewport);
      phone.removeEventListener("change", updateViewport);
    };
  }, [name, mobilePosition, position]);

  useEffect(() => {
    const element = videoRef.current;
    if (!element) return;
    const scrub = createVideoScrubber(element, name === "yacht-company" ? 30 : 24);
    const tick = (seconds: number) => {
      if (element.dataset.chapterPlayback === "auto") return;
      if (!near.current || document.hidden) { if (!element.paused) element.pause(); return; }
      scrub(target.current, seconds * 1000);
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); element?.pause(); };
  }, [name]);

  return (
    <video
      ref={videoRef}
      className={`scrub-video ${className}`}
      style={{ objectFit: fit, objectPosition: pos, ...style }}
      src={src ?? undefined}
      poster={showPoster ? `/media/${name}-poster.jpg` : undefined}
      onLoadedMetadata={() => {
        const video = videoRef.current;
        if (video && target.current > 0 && !video.seeking) video.currentTime = Math.min(target.current, Math.max(0, video.duration - 0.05));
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
