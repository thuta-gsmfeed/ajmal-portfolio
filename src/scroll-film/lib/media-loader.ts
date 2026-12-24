import { getConnection, preferSmallVideo } from "@/scroll-film/lib/connection";

const FILMS = ["journey", "founder", "truck-v4", "yacht-company", "gsmfeed-intro"];
// Preserve the uploaded files' quality, regardless of device or connection.
// Some originals retain legacy "-m" filenames; those are not lower-res files.
const ORIGINAL_SOURCES: Record<string, { mp4: string; webm: string }> = {
  "truck-v4": { mp4: "/media/truck-v4-m.mp4?quality=4k-v1", webm: "/media/truck-v4.webm?quality=original-v1" },
  "yacht-company": { mp4: "/media/yacht-company-m.mp4?quality=original-v1", webm: "/media/yacht-company.webm?quality=original-v1" },
  "gsmfeed-intro": { mp4: "/media/gsmfeed-intro.mp4?quality=original-v1", webm: "/media/gsmfeed%20intro.webm?quality=original-v1" },
};
let registration: Promise<ServiceWorker | null> | undefined;
let worker: ServiceWorker | null = null;
let focus = "";
let fallbackStarted = false;

export function videoSource(name: string) {
  const small = preferSmallVideo(getConnection());
  const probe = document.createElement("video");
  const h264 = probe.canPlayType('video/mp4; codecs="avc1.640028"') !== "";
  const original = ORIGINAL_SOURCES[name];
  if (original) return h264 ? original.mp4 : original.webm;
  return h264 ? `/media/${name}${small ? "-m" : ""}.mp4` : `/media/${name}.webm`;
}

function sendFocus(url: string) {
  focus = url;
  worker?.postMessage({ type: "FOCUS_MEDIA", url });
}

/** Let an uncached section jumped to by the visitor move to the front. */
export function prioritizeVideo(url: string) { if (url !== focus) sendFocus(url); }

async function fallbackQueue() {
  if (fallbackStarted || getConnection()?.saveData) return;
  fallbackStarted = true;
  // Without service workers, warming the HTTP cache is still useful, though
  // persistent range/offline reuse remains controlled by the browser.
  for (const name of FILMS) {
    if (document.hidden || !navigator.onLine) {
      await new Promise<void>(resolve => {
        const resume = () => {
          if (document.hidden || !navigator.onLine) return;
          document.removeEventListener("visibilitychange", resume);
          window.removeEventListener("online", resume);
          resolve();
        };
        document.addEventListener("visibilitychange", resume);
        window.addEventListener("online", resume);
      });
    }
    try {
      const response = await fetch(videoSource(name), { cache: "force-cache" });
      if (response.ok) await response.arrayBuffer();
    } catch { /* An unavailable film must not block later sections. */ }
  }
}

function ensureWorker() {
  if (registration) return registration;
  registration = (async () => {
    // Keep HMR and development bundles out of persistent storage.
    if (process.env.NODE_ENV !== "production") return null;
    if (!("serviceWorker" in navigator) || !window.isSecureContext) {
      void fallbackQueue();
      return null;
    }
    try {
      await navigator.serviceWorker.register("/media-cache-sw.js", { scope: "/", updateViaCache: "none" });
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise<void>(resolve => {
          const ready = () => { window.clearTimeout(timeout); navigator.serviceWorker.removeEventListener("controllerchange", ready); resolve(); };
          const timeout = window.setTimeout(ready, 2500);
          navigator.serviceWorker.addEventListener("controllerchange", ready);
        });
      }
      worker = navigator.serviceWorker.controller;
      return worker;
    } catch {
      void fallbackQueue();
      return null;
    }
  })();
  return registration;
}

/** Wait briefly for range-aware caching, then allow ordinary streaming. */
export async function prepareVideoSource(name: string) {
  const timeout = new Promise<null>(resolve => window.setTimeout(() => resolve(null), 1000));
  await Promise.race([ensureWorker(), timeout]);
  return videoSource(name);
}

export function startMediaLoading(reduced: boolean) {
  let cancelled = false;
  let warmURLs: string[] = [];
  const paused = () => document.hidden || !navigator.onLine || !!getConnection()?.saveData;
  const resume = () => {
    if (!paused() && warmURLs.length) worker?.postMessage({ type: "WARM_MEDIA", urls: warmURLs, paused: false });
    else worker?.postMessage({ type: "PAUSE_MEDIA", paused: paused() });
  };
  document.addEventListener("visibilitychange", resume);
  window.addEventListener("online", resume);
  window.addEventListener("offline", resume);
  void (async () => {
    const target = await ensureWorker();
    if (!target || cancelled) return;
    if (!reduced) sendFocus(focus || videoSource(FILMS[0]));
    let assets: string[] = [];
    try {
      const response = await fetch("/media-cache-manifest.json", { cache: "no-cache" });
      if (response.ok) {
        const manifest = await response.json();
        if (Array.isArray(manifest.assets)) assets = manifest.assets.filter((value: unknown): value is string => typeof value === "string");
      }
    } catch {}
    if (cancelled) return;
    const code = Array.from(document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src],link[rel="stylesheet"],link[rel="preload"]'))
      .map(element => element instanceof HTMLScriptElement ? element.src : element.href)
      .filter(url => new URL(url, location.href).pathname.startsWith("/_next/static/"));
    warmURLs = [...(!reduced ? FILMS.map(videoSource) : []), ...assets, ...code];
    target.postMessage({ type: "WARM_MEDIA", urls: warmURLs, paused: paused() });
  })();
  return () => {
    cancelled = true;
    document.removeEventListener("visibilitychange", resume);
    window.removeEventListener("online", resume);
    window.removeEventListener("offline", resume);
    worker?.postMessage({ type: "PAUSE_MEDIA", paused: true });
  };
}
