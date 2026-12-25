import { getConnection, preferSmallVideo } from "@/scroll-film/lib/connection";

const ORIGINAL_SOURCES: Record<string, { mp4: string; webm?: string }> = {
  founder: { mp4: "/media/founder.mp4?version=ajmal-20261225" },
  "truck-v4": { mp4: "/media/truck-v4-m.mp4?quality=4k-faststart-v2", webm: "/media/truck-v4.webm?quality=original-v1" },
  "yacht-company": { mp4: "/media/yacht-company-m.mp4?quality=faststart-v2", webm: "/media/yacht-company.webm?quality=original-v1" },
  "gsmfeed-intro": { mp4: "/media/gsmfeed-intro.mp4?quality=faststart-v2", webm: "/media/gsmfeed%20intro.webm?quality=original-v1" },
};
/** The video element owns buffering and byte-range requests. */
export function videoSource(name: string) {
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
