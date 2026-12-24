import { preload } from "react-dom";

declare global {
  interface Window {
    coolmixGlobePointsReady?: Promise<ArrayBuffer | null>;
  }
}

/** Warm the exact globe resources while the preceding product tour is visible. */
export function preloadShippingGlobe() {
  preload("/vendor/three-r128.min.js", { as: "script" });
  preload("/vendor/coolmix-events-globe.js", { as: "script" });
  if (window.coolmixGlobePointsReady) return;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 10000);
  window.coolmixGlobePointsReady = fetch("/data/shipping-globe-points-v1.bin", {
    signal: controller.signal,
    cache: "force-cache",
  }).then(response => {
    if (!response.ok) throw new Error("Globe points unavailable");
    return response.arrayBuffer();
  }).catch(() => {
    // Let an actual visit retry a speculative download that was interrupted.
    window.coolmixGlobePointsReady = undefined;
    return null;
  }).finally(() => window.clearTimeout(timeout));
}
