"use client";

import { useSyncExternalStore } from "react";

function subscribeMq(query: string) {
  return (cb: () => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
  };
}

const subReduced = subscribeMq("(prefers-reduced-motion: reduce)");
const touchQuery = "(pointer: coarse), (max-width: 767px)";
const subTouch = subscribeMq(touchQuery);

/** Native scrolling and image sequences on phones and touch-first tablets. */
export function useTouchDevice() {
  return useSyncExternalStore(subTouch, () => window.matchMedia(touchQuery).matches, () => false);
}

/** True when the visitor asked the OS for reduced motion. False on the server. */
export function useReducedMotion() {
  return useSyncExternalStore(
    subReduced,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}
