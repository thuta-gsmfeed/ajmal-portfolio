export type Tiers = { lite: string; full: string; poster?: string };

/** Download order. An arrival also interrupts whatever is downloading. */
export const ARRIVAL = 0, LITE = 1, FULL_WANTED = 2, FULL = 3;

type Job = { url: string; rank: number; promise: Promise<Blob>; resolve: (blob: Blob) => void; reject: (error: unknown) => void };

const jobs = new Map<string, Job>();
const queue: Job[] = [];
let active: { job: Job; controller: AbortController } | undefined;

/**
 * Download a whole film once and keep it. Seeking inside a local file never
 * waits for the network, unlike range requests per seek.
 *
 * Films download one at a time by rank: first the small copies in page order,
 * which only stand in until the full-quality films that follow have arrived.
 */
export function loadFilm(url: string, rank: number): Promise<Blob> {
  let job = jobs.get(url);
  if (!job) {
    let resolve!: Job["resolve"], reject!: Job["reject"];
    const promise = new Promise<Blob>((yes, no) => { resolve = yes; reject = no; });
    promise.catch(() => {}); // A prefetch has nobody waiting for its failure.
    job = { url, rank, promise, resolve, reject };
    jobs.set(url, job);
    queue.push(job);
  } else job.rank = Math.min(job.rank, rank);
  if (rank === ARRIVAL && active && active.job.rank !== ARRIVAL && queue.includes(job)) {
    const { job: interrupted, controller } = active;
    active = undefined;
    queue.unshift(interrupted);
    controller.abort();
  }
  void next();
  return job.promise;
}

async function next() {
  if (active || !queue.length) return;
  // Array sorting is stable, so films of one rank keep their order.
  queue.sort((a, b) => a.rank - b.rank);
  const job = queue.shift()!;
  const run = { job, controller: new AbortController() };
  active = run;
  try {
    const response = await fetch(job.url, { signal: run.controller.signal, priority: job.rank === ARRIVAL ? "high" : "auto" });
    if (!response.ok) throw new Error("Video unavailable");
    const blob = await response.blob();
    if (active !== run) return;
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
