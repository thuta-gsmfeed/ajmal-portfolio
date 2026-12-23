"use client";

import type Lenis from "lenis";

/** Shared smooth-scroll handle so any component can jump the film to a position. */
export const scroller: { lenis: Lenis | null } = { lenis: null };

export function scrollToY(y: number, immediate = false) {
  if (scroller.lenis) {
    scroller.lenis.scrollTo(y, {
      immediate,
      duration: 1.6,
      easing: (t: number) => 1 - Math.pow(1 - t, 4),
    });
  } else {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: y, behavior: immediate || reduce ? "auto" : "smooth" });
  }
}

/** Coordinates the opening animation with the preloader. */
export const EV_START = "film:start";

declare global {
  interface Window {
    __filmStarted?: boolean;
  }
}
