"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";
import { gsap } from "@/scroll-film/lib/gsap";
import { prepareVideoSource, prioritizeVideo, videoSource } from "@/scroll-film/lib/media-loader";

export type ScrubHandle = {
  /** Ask the film to settle on this time (seconds). */
  seek: (t: number) => void;
  el: () => HTMLVideoElement | null;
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
const ScrubVideo = forwardRef<ScrubHandle, Props>(function ScrubVideo(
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
      el: () => videoRef.current,
    }),
    [],
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    let cancelled = false;
    if (mobilePosition && window.matchMedia("(max-width: 767px)").matches) setPos(mobilePosition);

    const soon = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          soon.disconnect();
          setShowPoster(true);
          void prepareVideoSource(name).then(source => { if (!cancelled) setSrc(source); });
        }
      },
      { rootMargin: "300% 0px" },
    );
    const visible = new IntersectionObserver(([e]) => {
      near.current = e.isIntersecting;
      setBuffer(e.isIntersecting);
      if (e.isIntersecting) {
        prioritizeVideo(videoSource(name));
        // An off-screen speculative request may have yielded to a skipped-to
        // section. Retry playback when this section is visited again.
        if (video.error && video.hasAttribute("src")) video.load();
      }
    }, {
      rootMargin: name === "truck-v4" ? "200% 0px" : "75% 0px",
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
      cancelled = true;
      soon.disconnect();
      visible.disconnect();
      window.removeEventListener("touchstart", unlock);
    };
  }, [name, mobilePosition]);

  useEffect(() => {
    const element = videoRef.current;
    let playPending = false;
    const tick = () => {
      const v = videoRef.current;
      if (!v) return;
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

export default ScrubVideo;
