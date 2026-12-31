import { getConnection, preferSmallVideo } from "@/scroll-film/lib/connection";

const ORIGINAL_SOURCES: Record<string, { mp4: string; webm?: string }> = {
  founder: { mp4: "/media/founder.mp4?version=ajmal-20261225" },
  "truck-v4": { mp4: "/media/truck-original.mp4?version=coolmix-20261228" },
  "yacht-company": { mp4: "/media/yacht-company-m.mp4?quality=faststart-v2", webm: "/media/yacht-company.webm?quality=original-v1" },
  "gsmfeed-intro": { mp4: "/media/gsmfeed-intro.mp4?quality=faststart-v2", webm: "/media/gsmfeed%20intro.webm?quality=original-v1" },
};
const SCRUB_SOURCES: Record<string, string> = {
  founder: "/media/scrub/founder.mp4",
  "truck-v4": "/media/scrub/truck.mp4",
  "yacht-company": "/media/scrub/yachts.mp4",
};
// These crops preserve the existing focal points and 1080px image height.
// Wider layouts retain the full landscape frame (including phone landscape).
export const PHONE_SCRUB_QUERY = "(max-width: 767px) and (max-aspect-ratio: 2/3)";
const PHONE_SOURCES: Record<string, string> = {
  founder: "/media/scrub/phone-v1/founder.mp4",
  "truck-v4": "/media/scrub/phone-v1/truck.mp4",
  "yacht-company": "/media/scrub/phone-v1/yachts.mp4",
};

/** Compatibility alias for callers that select a scrub source. */
export function mobileScrubSource(name: string) {
  return videoSource(name);
}
/** The video element owns buffering and byte-range requests. */
export function videoSource(name: string) {
  if (name === "journey") {
    return window.matchMedia("(max-width: 767px)").matches
      ? "/media/scrub/journey-portrait.mp4" : "/media/journey.mp4";
  }
  if (SCRUB_SOURCES[name]) {
    return window.matchMedia(PHONE_SCRUB_QUERY).matches ? PHONE_SOURCES[name] : SCRUB_SOURCES[name];
  }
  const small = preferSmallVideo(getConnection());
  const probe = document.createElement("video");
  const h264 = probe.canPlayType('video/mp4; codecs="avc1.640028"') !== "";
  const original = ORIGINAL_SOURCES[name];
  if (original) return h264 || !original.webm ? original.mp4 : original.webm;
  return h264 ? `/media/${name}${small ? "-m" : ""}.mp4` : `/media/${name}.webm`;
}

/** Update returning visitors off the retired cache; new visits register nothing. */
export async function retireLegacyMediaCache() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    for (const registration of registrations) {
      const script = registration.active?.scriptURL ?? registration.waiting?.scriptURL ?? registration.installing?.scriptURL;
      if (!script || new URL(script).pathname !== "/media-cache-sw.js") continue;
      await registration.update();
    }
  } catch {
    // Offline visitors can retire their old worker on the next online visit.
  }
}
