"use client";

import type Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";

/** Shared smooth-scroll handle so any component can jump the film to a position. */
export const scroller: { lenis: Lenis | null; navigating: boolean } = { lenis: null, navigating: false };

export const EV_NAVIGATE = "film:navigate";
let navigation: gsap.core.Animation | undefined;

export function cancelNavigation() {
  navigation?.kill();
  navigation = undefined;
  if (scroller.navigating) {
    scroller.lenis?.stop();
    scroller.lenis?.start();
  }
  scroller.navigating = false;
}

/** Section controls land directly; only ordinary scrolling plays transitions. */
export function scrollToY(y: number) {
  cancelNavigation();
  window.dispatchEvent(new Event(EV_NAVIGATE));
  const target = Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight));
  scroller.navigating = true;
  try {
    if (scroller.lenis) scroller.lenis.scrollTo(target, { immediate: true, force: true });
    else window.scrollTo({ top: target, behavior: "instant" });
    ScrollTrigger.update();
    for (const trigger of ScrollTrigger.getAll()) {
      const scrubTween = trigger.getTween();
      if (scrubTween && typeof scrubTween.pause === "function") scrubTween.pause();
      trigger.animation?.totalProgress(trigger.progress);
    }
  } finally {
    // Keep entry callbacks suppressed through the browser's scroll event.
    requestAnimationFrame(() => {
      scroller.navigating = false;
      scroller.lenis?.start();
    });
  }
}

/** Coordinates the opening animation with the preloader. */
export const EV_START = "film:start";

declare global {
  interface Window {
    __filmStarted?: boolean;
  }
}
