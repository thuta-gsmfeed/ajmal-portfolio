import type { Connection } from "@/scroll-film/lib/connection";

export type Tiers = { lite: string; full: string; poster?: string };

/** Speed, in megabits per second, at which the sharper film is worth fetching. */
export const FULL_MIN_MBPS = 5;
const WIDE_FULL_MIN_MBPS = 15;

type Job = { url: string; urgent: boolean; promise: Promise<Blob>; resolve: (blob: Blob) => void; reject: (error: unknown) => void };

const jobs = new Map<string, Job>();
const queue: Job[] = [];
let active: { job: Job; controller: AbortController } | undefined;
let idle: Array<() => void> = [];
let measuredMbps: number | undefined;

/**
 * Download a whole lite film once and keep it (about 1 MB each). Seeking inside
 * a local file never waits for the network, unlike range requests per seek.
 *
 * Films download one at a time in the order requested. An urgent film, one the
 * visitor has reached or jumped to, goes first and interrupts the current one.
 */
export function loadLite(url: string, urgent = false): Promise<Blob> {
  let job = jobs.get(url);
  if (!job) {
    let resolve!: Job["resolve"], reject!: Job["reject"];
    const promise = new Promise<Blob>((yes, no) => { resolve = yes; reject = no; });
    promise.catch(() => {}); // A prefetch has nobody waiting for its failure.
    job = { url, urgent, promise, resolve, reject };
    jobs.set(url, job);
    queue.push(job);
  }
  if (urgent) job.urgent = true;
  const position = queue.indexOf(job);
  if (urgent && position >= 0) {
    queue.unshift(...queue.splice(position, 1));
    if (active) {
      const { job: interrupted, controller } = active;
      active = undefined;
      queue.splice(1, 0, interrupted);
      controller.abort();
    }
  }
  void next();
  return job.promise;
}

async function next() {
  if (active) return;
  const job = queue.shift();
  if (!job) {
    const waiting = idle; idle = [];
    waiting.forEach(resume => resume());
    return;
  }
  const run = { job, controller: new AbortController() };
  active = run;
  try {
    const response = await fetch(job.url, { signal: run.controller.signal, priority: job.urgent ? "high" : "auto" });
    if (!response.ok) throw new Error("Video unavailable");
    const began = performance.now();
    const blob = await response.blob();
    if (active !== run) return;
    // The download doubles as a speed test, because Safari has no Network
    // Information API. Anything quicker than this came from the browser cache.
    const elapsed = performance.now() - began;
    if (elapsed > 60) measuredMbps = blob.size * 8 / elapsed / 1000;
    job.resolve(blob);
  } catch (error) {
    if (active !== run) return; // Interrupted: already back in the queue.
    // A failed download may be retried when the visitor comes back to the scene.
    jobs.delete(job.url);
    job.reject(error);
  }
  active = undefined;
  void next();
}

/** Upgrades wait until every requested lite film has arrived. */
export function liteIdle(): Promise<void> {
  return active || queue.length ? new Promise(resolve => idle.push(resolve)) : Promise.resolve();
}

export function canUpgrade(wide: boolean, connection?: Pick<Connection, "saveData" | "effectiveType" | "downlink">) {
  if (connection?.saveData || ["slow-2g", "2g", "3g"].includes(connection?.effectiveType ?? "")) return false;
  const mbps = measuredMbps ?? connection?.downlink ?? FULL_MIN_MBPS;
  return mbps >= (wide ? WIDE_FULL_MIN_MBPS : FULL_MIN_MBPS);
}
