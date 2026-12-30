/** Map the active caption's passage through its reading line to its demo part. */
export function demoTime(part, top, height, line) {
  const progress = Math.max(0, Math.min(1, (line - top) / Math.max(1, height)));
  return part[0] + (part[1] - part[0]) * progress;
}

/** A short, frame-rate-independent follow; no autonomous playback while idle. */
export function followPlayhead(current, target, elapsed) {
  if (Math.abs(target - current) < 0.005) return target;
  return current + (target - current) * (1 - Math.exp(-Math.max(0, elapsed) / 0.08));
}

/** Slide into the sticky reading position, hold, then leave with the caption. */
export function captionPose(top, bottom, stickyTop, viewport) {
  const clamp = value => Math.max(0, Math.min(1, value));
  const entry = clamp((viewport - top) / Math.max(1, viewport - stickyTop));
  const exit = clamp((bottom - viewport * 0.35) / Math.max(1, viewport * 0.8));
  return { opacity: entry * exit, y: 64 * (1 - entry) - 40 * (1 - exit) };
}
