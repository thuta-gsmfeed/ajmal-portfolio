"use client";

import { useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/scroll-film/lib/gsap";
import { useReducedMotion, useTouchDevice } from "@/scroll-film/lib/hooks";
import { cancelNavigation, scroller } from "@/scroll-film/lib/scroll";

// Higher lerp follows input more quickly; lower values give a longer glide.
export const SCROLL_LERP = 0.1;

export default function SmoothScroll() {
  const pathname = usePathname();
  const reduced = useReducedMotion();
  const touch = useTouchDevice();
  useLayoutEffect(() => {
    if (reduced || touch) return;
    const lenis = new Lenis({
      lerp: SCROLL_LERP, smoothWheel: true, syncTouch: false,
      anchors: true, autoRaf: false,
      prevent: node => node.matches('[data-lenis-prevent], [role="dialog"], dialog, textarea, select'),
    });
    scroller.lenis = lenis;
    const update = () => ScrollTrigger.update();
    const tick = (seconds: number) => lenis.raf(seconds * 1000);
    lenis.on("scroll", update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    let disposed = false;
    const refresh = () => { if (!disposed) { lenis.resize(); ScrollTrigger.refresh(); } };
    window.addEventListener("load", refresh);
    void document.fonts.ready.then(refresh);
    return () => {
      disposed = true;
      cancelNavigation();
      window.removeEventListener("load", refresh);
      gsap.ticker.remove(tick);
      lenis.off("scroll", update);
      lenis.destroy();
      if (scroller.lenis === lenis) scroller.lenis = null;
    };
  }, [pathname, reduced, touch]);
  return null;
}
