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
/** Phones: every film has its own vertical edition. */
export const PHONE_QUERY = "(max-width: 767px)";
// Truck and Yachts fill the screen, centered. A portrait screen up to 3:4 shows
// exactly the pixels in their 810x1080 crops, so portrait tablets use those.
export const PORTRAIT_SCRUB_QUERY = "(max-aspect-ratio: 3/4)";
type Film = { src: string; poster: string };
// Founder uses the supplied vertical edit; Truck retains its previous mobile edition.
const PHONE_FILMS: Record<string, Film> = {
  journey: { src: "/media/scrub/phone-v3/journey.mp4", poster: "/media/scrub/poster-v1/journey.webp" },
  founder: { src: "/media/scrub/phone-v4/founder.mp4", poster: "/media/scrub/poster-v2/founder.webp" },
  "truck-v4": { src: "/media/scrub/phone-v3/truck.mp4", poster: "/media/scrub/poster-v1/truck.webp" },
};
const PORTRAIT_FILMS: Record<string, Film> = {
  "truck-v4": { src: "/media/scrub/phone-v3/truck.mp4", poster: "/media/scrub/poster-v1/truck.webp" },
  "yacht-company": { src: "/media/scrub/phone-v3/yachts.mp4", poster: "/media/scrub/poster-v1/yachts.webp" },
};

function verticalFilm(name: string): Film | undefined {
  if (PHONE_FILMS[name] && window.matchMedia(PHONE_QUERY).matches) return PHONE_FILMS[name];
  if (PORTRAIT_FILMS[name] && window.matchMedia(PORTRAIT_SCRUB_QUERY).matches) return PORTRAIT_FILMS[name];
}

/** The first frame of the film that will be shown, so nothing jumps when it starts. */
export function filmPoster(name: string) {
  return verticalFilm(name)?.poster ?? `/media/${name}-poster.jpg`;
}

/** Compatibility alias for callers that select a scrub source. */
export function mobileScrubSource(name: string) {
  return videoSource(name);
}
/** The video element owns buffering and byte-range requests. */
export function videoSource(name: string) {
  const vertical = verticalFilm(name);
  if (vertical) return vertical.src;
  if (name === "journey") return "/media/journey.mp4";
  if (SCRUB_SOURCES[name]) return SCRUB_SOURCES[name];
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
