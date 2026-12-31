/** Coalesce scroll updates into source frames, with only one decoder seek in flight. */
export function createVideoScrubber(video: HTMLVideoElement, fps: number, limit = (goal: number, now: number) => (void now, goal)) {
  let lastSeek = -Infinity;
  return (target: number, now: number) => {
    // Metadata is enough to seek. Safari may hold back frames until it is asked.
    if (video.readyState < 1 || video.dataset.chapterPlayback === "auto") return;
    if (!Number.isFinite(video.duration) || video.duration <= 0 || !Number.isFinite(target)) return;
    const end = Math.max(0, video.duration - 1 / fps);
    const goal = limit(Math.min(end, Math.max(0, Math.round(target * fps) / fps)), now);
    if (Math.round(goal * fps) === Math.round(video.currentTime * fps)) return;
    // A 120 Hz phone should not ask the decoder for 120 independent seeks/s.
    if (now - lastSeek < 1000 / 30 - 1) return;
    // One seek at a time, unless the decoder has gone quiet on an old target.
    if (video.seeking && now - lastSeek < 1500) return;
    video.currentTime = goal;
    lastSeek = now;
  };
}

/**
 * Keep a moving scroll inside the part of a film that has already downloaded:
 * the picture keeps moving and the download continues undisturbed. Once the
 * scroll rests, go to the exact frame, even if it has to be fetched first. Some
 * phones stop downloading while a video is paused; then ask for the frame too.
 */
export function withinBuffer(video: HTMLVideoElement, fps: number) {
  let previous = -1, movedAt = -Infinity, amount = -1, grewAt = 0;
  return (goal: number, now: number) => {
    if (goal !== previous) { previous = goal; movedAt = now; }
    const { buffered, currentTime } = video;
    let nearest = currentTime, distance = Infinity, total = 0;
    for (let i = 0; i < buffered.length; i++) total += buffered.end(i) - buffered.start(i);
    if (total !== amount) { amount = total; grewAt = now; }
    for (let i = 0; i < buffered.length; i++) {
      const start = buffered.start(i), last = Math.max(start, buffered.end(i) - 2 / fps);
      const inside = Math.min(last, Math.max(start, goal));
      if (goal >= start && goal <= buffered.end(i)) return goal;
      if (Math.abs(goal - inside) < distance) { nearest = inside; distance = Math.abs(goal - inside); }
    }
    return now - movedAt > 300 || now - grewAt > 1500 ? goal : nearest;
  };
}

/**
 * Notice a film that has stopped for good, for example because its connection
 * died while the browser was in the background. Says true when it is time to load
 * it again: the wanted frame is missing, and nothing has arrived for a while.
 */
export function createStallWatch(video: HTMLVideoElement) {
  let amount = -1, grewAt = -1, since = -1, patience = 3000, returned = false;
  const alive = () => { since = -1; patience = 3000; };
  video.addEventListener("seeked", alive);
  return {
    /** Back from the background: an unfinished download must prove it is alive. */
    hurry: () => { since = grewAt = -1; returned = true; },
    /** Off screen: do not count this time. */
    rest: () => { since = grewAt = -1; },
    stalled: (shown: boolean, now: number) => {
      const { buffered } = video;
      let total = 0;
      for (let i = 0; i < buffered.length; i++) total += buffered.end(i) - buffered.start(i);
      if (total !== amount) { amount = total; grewAt = now; alive(); }
      if (grewAt < 0) grewAt = now;
      if (shown || since < 0) since = now;
      const unfinished = video.networkState === 2 && !(video.duration > 0 && total > video.duration - 0.5);
      if (returned && !unfinished) returned = false;
      const dead = video.error ? now - since >= patience / 3
        : now - since >= patience || (returned && now - grewAt >= 2000);
      if (!dead) return false;
      since = grewAt = now; returned = false; patience = Math.min(30000, patience * 2);
      return true;
    },
    stop: () => video.removeEventListener("seeked", alive),
  };
}
