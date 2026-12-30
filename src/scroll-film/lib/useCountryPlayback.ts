"use client";

import { useEffect } from "react";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";
import { EV_NAVIGATE, EV_PLAY_CHAPTER, scroller } from "@/scroll-film/lib/scroll";
import { useTouchDevice } from "@/scroll-film/lib/hooks";

type Stop = { t: number; end?: number };

/** Optional rail-button playback only. Normal scrolling never starts a timed tour. */
export function useCountryPlayback(reduced: boolean, stops: Stop[], timeAt: (screen: number) => number, screenAt: (time: number) => number, start: number, end: number, closingScreen = end, durationFor?: (from: number, to: number) => number, finalScreen = closingScreen, sectionId = "journey", activationScreen = 0, autoplayEndTime?: number) {
  // Retain the positional API while existing chapter callers migrate.
  void finalScreen; void activationScreen;
  const touch = useTouchDevice();
  useEffect(() => {
    if (reduced || touch) return;
    let pending: AbortController | undefined;
    let stop: (() => void) | undefined;
    const cancel = () => {
      pending?.abort(); pending = undefined;
      stop?.(); stop = undefined;
    };
    const write = (screen: number) => {
      const section = document.getElementById(sectionId);
      if (!section) return;
      const y = section.getBoundingClientRect().top + window.scrollY + screen * window.innerHeight;
      if (scroller.lenis) scroller.lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
      ScrollTrigger.update();
    };
    const playChapter = (event: Event) => {
      if ((event as CustomEvent<{ id: string }>).detail?.id !== sectionId) return;
      const video = document.getElementById(sectionId)?.querySelector("video");
      if (!video) return;
      cancel(); write(start);
      const play = () => {
        pending?.abort(); pending = undefined;
        const to = autoplayEndTime ?? timeAt(end);
        video.currentTime = timeAt(start);
        video.playbackRate = 1;
        video.dataset.chapterPlayback = "auto";
        const tick = () => {
          write(screenAt(Math.min(video.currentTime, to)));
          if (video.ended || video.currentTime >= to - 0.05) {
            cancel(); video.currentTime = to; write(screenAt(to));
          }
        };
        const cleanup = () => {
          gsap.ticker.remove(tick); video.removeEventListener("error", cancel);
          video.pause(); delete video.dataset.chapterPlayback;
        };
        stop = cleanup;
        video.addEventListener("error", cancel, { once: true });
        gsap.ticker.add(tick);
        void video.play().catch(() => { if (stop === cleanup) cancel(); });
      };
      if (video.readyState < 2) {
        pending = new AbortController();
        video.addEventListener("loadeddata", play, { once: true, signal: pending.signal });
        video.addEventListener("error", cancel, { once: true, signal: pending.signal });
      } else play();
    };
    const key = (event: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End", "Escape"].includes(event.key)) cancel();
    };
    window.addEventListener(EV_NAVIGATE, cancel);
    window.addEventListener(EV_PLAY_CHAPTER, playChapter);
    // Input always wins. Never prevent a gesture or stop the shared scroller.
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchstart", cancel, { passive: true });
    window.addEventListener("pointerdown", cancel, { passive: true });
    window.addEventListener("keydown", key);
    return () => {
      cancel();
      window.removeEventListener(EV_NAVIGATE, cancel);
      window.removeEventListener(EV_PLAY_CHAPTER, playChapter);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("pointerdown", cancel);
      window.removeEventListener("keydown", key);
    };
  }, [reduced, touch, timeAt, screenAt, start, end, sectionId, autoplayEndTime]);
}
