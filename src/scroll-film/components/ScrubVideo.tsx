"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type CSSProperties } from "react";
import { gsap } from "@/scroll-film/lib/gsap";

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

function pickSource(name: string) {
  const mobile = window.matchMedia("(max-width: 767px)").matches;
  const probe = document.createElement("video");
  const h264 = probe.canPlayType('video/mp4; codecs="avc1.640028"') !== "";
  return h264 ? `/media/${name}${mobile ? "-m" : ""}.mp4` : `/media/${name}.webm`;
}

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
    if (mobilePosition && window.matchMedia("(max-width: 767px)").matches) setPos(mobilePosition);

    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;

    const soon = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          soon.disconnect();
          setShowPoster(true);
          if (!conn?.saveData) setSrc(pickSource(name));
        }
      },
      { rootMargin: "200% 0px 200% 0px" },
    );
    const visible = new IntersectionObserver(([e]) => (near.current = e.isIntersecting), {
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
    };
  }, [name, mobilePosition]);

  useEffect(() => {
    const tick = () => {
      const v = videoRef.current;
      if (!v || !near.current || v.readyState < 1 || v.seeking) return;
      const end = Math.max(0, (v.duration || 0) - 0.05);
      const goal = Math.min(target.current, end);
      const diff = goal - v.currentTime;
      if (Math.abs(diff) < 1 / 90) return;
      v.currentTime = Math.abs(diff) < 0.09 ? goal : v.currentTime + diff * 0.42;
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  return (
    <video
      ref={videoRef}
      className={className}
      style={{ objectFit: fit, objectPosition: pos, ...style }}
      src={src ?? undefined}
      poster={showPoster ? `/media/${name}-poster.jpg` : undefined}
      muted
      playsInline
      preload={src ? "auto" : "none"}
      aria-hidden="true"
      tabIndex={-1}
      disablePictureInPicture
    />
  );
});

export default ScrubVideo;
