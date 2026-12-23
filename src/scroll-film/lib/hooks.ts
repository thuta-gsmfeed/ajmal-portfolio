"use client";

import { useEffect, useState, useSyncExternalStore, type RefObject } from "react";

function subscribeMq(query: string) {
  return (cb: () => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
  };
}

const subReduced = subscribeMq("(prefers-reduced-motion: reduce)");

/** True when the visitor asked the OS for reduced motion. False on the server. */
export function useReducedMotion() {
  return useSyncExternalStore(
    subReduced,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}

/** True once the element is within `margin` of the viewport. Stays reactive. */
export function useNearViewport(ref: RefObject<Element | null>, margin = "100% 0px") {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return near;
}
