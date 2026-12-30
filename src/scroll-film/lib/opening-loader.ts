export const OPENING_MIN_MS = 700;
export const OPENING_MAX_MS = 8000;

/** Readiness stages, not a claimed percentage of bytes downloaded. */
export function openingStatus(fonts: boolean, logo: boolean, media: boolean, elapsed: number) {
  const timedOut = elapsed >= OPENING_MAX_MS;
  const ready = timedOut || (fonts && logo && media);
  return {
    progress: ready ? 1 : (fonts ? 0.25 : 0) + (logo ? 0.1 : 0) + (media ? 0.65 : 0),
    canExit: ready && elapsed >= OPENING_MIN_MS,
    timedOut,
  };
}
