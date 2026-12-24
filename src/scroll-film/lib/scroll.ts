"use client";

import type Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";

/** Shared smooth-scroll handle so any component can jump the film to a position. */
export const scroller: { lenis: Lenis | null; navigating: boolean } = { lenis: null, navigating: false };

export const EV_NAVIGATE = "film:navigate";
let navigation: gsap.core.Animation | undefined;
let veil: HTMLDivElement | undefined;

export function cancelNavigation() {
  navigation?.kill();
  navigation = undefined;
  veil?.remove();
  veil = undefined;
  if (scroller.navigating) {
    scroller.lenis?.stop();
    scroller.lenis?.start();
  }
  scroller.navigating = false;
}

export function scrollToY(y: number, immediate = false) {
  cancelNavigation();
  window.dispatchEvent(new Event(EV_NAVIGATE));
  const target = Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight));
  const screens = Math.abs(target - window.scrollY) / window.innerHeight;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const land = () => {
    if (scroller.lenis) scroller.lenis.scrollTo(target, { immediate: true, force: true });
    else window.scrollTo({ top: target, behavior: "instant" });
    ScrollTrigger.update();
  };
  if (immediate || reduce || screens < 0.05) { land(); return; }

  scroller.navigating = true;
  scroller.lenis?.stop();
  if (screens > 3) {
    // Crossing dozens of pinned viewports would rush every scene backwards.
    // Hide the reposition, let scrubbed scenes settle, then reveal the target.
    veil = document.createElement("div");
    veil.setAttribute("aria-hidden", "true");
    veil.dataset.navigationVeil = "";
    Object.assign(veil.style, {
      position: "fixed", inset: "0", zIndex: "150", background: "#060606",
      opacity: "0", touchAction: "none",
    });
    veil.addEventListener("wheel", event => event.preventDefault(), { passive: false });
    document.body.appendChild(veil);
    navigation = gsap.timeline({ onComplete: cancelNavigation })
      .to(veil, { opacity: 1, duration: 0.45, ease: "power2.inOut" })
      .call(land)
      .to(veil, { opacity: 0, duration: 0.65, ease: "power2.inOut" }, "+=0.5");
    return;
  }

  const position = { y: window.scrollY };
  navigation = gsap.to(position, {
    y: target, duration: Math.min(2.8, 0.9 + screens * 0.6), ease: "sine.inOut",
    onUpdate: () => {
      if (scroller.lenis) scroller.lenis.scrollTo(position.y, { immediate: true, force: true });
      else window.scrollTo({ top: position.y, behavior: "instant" });
      ScrollTrigger.update();
    },
    onComplete: cancelNavigation,
  });
}

/** Coordinates the opening animation with the preloader. */
export const EV_START = "film:start";

declare global {
  interface Window {
    __filmStarted?: boolean;
  }
}
