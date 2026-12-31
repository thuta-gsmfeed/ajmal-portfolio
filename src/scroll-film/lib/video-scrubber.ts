/** Coalesce scroll updates into source frames, with only one decoder seek in flight. */
export function createVideoScrubber(video: HTMLVideoElement, fps: number) {
  let lastSeek = -Infinity;
  return (target: number, now: number) => {
    if (video.readyState < 2 || video.seeking || video.dataset.chapterPlayback === "auto") return;
    if (!Number.isFinite(video.duration) || video.duration <= 0 || !Number.isFinite(target)) return;
    const end = Math.max(0, video.duration - 1 / fps);
    const goal = Math.min(end, Math.max(0, Math.round(target * fps) / fps));
    if (Math.round(goal * fps) === Math.round(video.currentTime * fps)) return;
    // A 120 Hz phone should not ask the decoder for 120 independent seeks/s.
    if (now - lastSeek < 1000 / 30 - 1) return;
    video.currentTime = goal;
    lastSeek = now;
  };
}
