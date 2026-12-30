"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";
import { gsap } from "@/scroll-film/lib/gsap";
import { videoSource } from "@/scroll-film/lib/media-loader";
import { useReducedMotion, useTouchDevice } from "@/scroll-film/lib/hooks";
import ScrollSequence from "./ScrollSequence";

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
const DesktopScrubVideo = forwardRef<ScrubHandle, Props>(function DesktopScrubVideo(
  { name, className = "", style, position = "50% 50%", mobilePosition, fit = "cover" },
  ref,
) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const target = useRef(0);
  const near = useRef(false);
  const [showPoster, setShowPoster] = useState(name === "journey");
  const [src, setSrc] = useState<string | null>(null);
  const [buffer, setBuffer] = useState(false);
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
    let sourceLoaded = false;
    const updateViewport = () => {
      setPos(mobile.matches && mobilePosition ? mobilePosition : position);
      if (sourceLoaded && name === "journey") setSrc(videoSource(name));
    };
    updateViewport();
    mobile.addEventListener("change", updateViewport);

    const soon = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          soon.disconnect();
          setShowPoster(true);
          sourceLoaded = true;
          setSrc(videoSource(name));
        }
      },
      { rootMargin: "100% 0px" },
    );
    const visible = new IntersectionObserver(([e]) => {
      near.current = e.isIntersecting;
      setBuffer(e.isIntersecting);
      if (e.isIntersecting) {
        // Retry a failed network request when the visitor returns to this scene.
        if (video.error && video.hasAttribute("src")) video.load();
      }
    }, {
      rootMargin: "25% 0px",
    });
    soon.observe(video);
    visible.observe(video);

    // iOS only paints seeked frames after the element has been played once.
    const unlock = () => {
      if (!video.hasAttribute("src")) return;
      window.removeEventListener("touchstart", unlock);
      video.play().then(() => video.pause()).catch(() => {});
    };
    window.addEventListener("touchstart", unlock, { passive: true });

    return () => {
      soon.disconnect();
      visible.disconnect();
      window.removeEventListener("touchstart", unlock);
      mobile.removeEventListener("change", updateViewport);
    };
  }, [name, mobilePosition, position]);

  useEffect(() => {
    const element = videoRef.current;
    let playPending = false;
    const tick = () => {
      const v = videoRef.current;
      if (!v) return;
      if (v.dataset.chapterPlayback === "auto") return;
      if (!near.current) { if (!v.paused) v.pause(); return; }
      if (v.readyState < 1 || v.seeking) return;
      const end = Math.max(0, (v.duration || 0) - 0.05);
      const goal = Math.min(target.current, end);
      const diff = goal - v.currentTime;
      if (name === "truck-v4") {
        // Decode forward motion normally instead of repeatedly decoding the
        // original 4K file's GOP from its keyframe for every scroll update.
        if (diff > 0.06 && diff < 1.5) {
          v.playbackRate = Math.max(0.5, Math.min(2, diff * 4));
          if (v.paused && !playPending) {
            playPending = true;
            void v.play().catch(() => {}).finally(() => { playPending = false; });
          }
          return;
        }
        if (!v.paused) v.pause();
        if (Math.abs(diff) > 0.08) v.currentTime = goal;
        return;
      }
      if (Math.abs(diff) < 1 / 90) return;
      v.currentTime = Math.abs(diff) < 0.09 ? goal : v.currentTime + diff * 0.42;
    };
    gsap.ticker.add(tick);
    return () => { gsap.ticker.remove(tick); element?.pause(); };
  }, [name]);

  return (
    <video
      ref={videoRef}
      className={className}
      style={{ objectFit: fit, objectPosition: pos, ...style }}
      src={src ?? undefined}
      poster={showPoster ? `/media/${name}-poster.jpg` : undefined}
      muted
      crossOrigin="anonymous"
      playsInline
      preload={src ? buffer ? "auto" : "metadata" : "none"}
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
    />
  );
});

const ScrubVideo = forwardRef<ScrubHandle, Props>(function ScrubVideo(props, ref) {
  const touch = useTouchDevice();
  const reduced = useReducedMotion();
  if (reduced) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={`/media/${props.name}-poster.jpg`} alt="" className={props.className} style={{ objectFit: props.fit ?? "cover", objectPosition: props.mobilePosition ?? props.position ?? "50% 50%", ...props.style }} />;
  }
  if (touch) return <ScrollSequence {...props} ref={ref} position={props.mobilePosition ?? props.position ?? "50% 50%"} fit={props.fit ?? "cover"} />;
  return <DesktopScrubVideo {...props} ref={ref} />;
});

export default ScrubVideo;
