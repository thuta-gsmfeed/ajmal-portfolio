export const OPENING_MIN_MS = 700;
export const OPENING_MAX_MS = 30000;

/** Buffered timeline coverage, including browsers that split it into ranges. */
export function videoBufferProgress(video: Pick<HTMLVideoElement, "duration" | "buffered">) {
  if (!Number.isFinite(video.duration) || video.duration <= 0) return 0;
  let seconds = 0;
  for (let i = 0; i < video.buffered.length; i++) {
    seconds += Math.max(0, video.buffered.end(i) - video.buffered.start(i));
  }
  return Math.min(1, seconds / video.duration);
}

/** Readiness stages, not a claimed percentage of bytes downloaded. */
export function openingStatus(fonts: boolean, logo: boolean, media: boolean, elapsed: number, buffered = media ? 1 : 0) {
  const timedOut = elapsed >= OPENING_MAX_MS;
  const ready = timedOut || (fonts && logo && media);
  return {
    progress: ready ? 1 : (fonts ? 0.25 : 0) + (logo ? 0.1 : 0) + Math.min(0.99, buffered) * 0.65,
    canExit: ready && elapsed >= OPENING_MIN_MS,
    timedOut,
  };
}
