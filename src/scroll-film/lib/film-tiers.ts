type Job = { url: string; controller: AbortController; done: Promise<void>; blob?: Blob; began: number; received: number; total: number };

/** Longest wait, in milliseconds, for a download that is about to finish. */
const WORTH_WAITING = 3000;

const jobs = new Map<string, Job>();
const queue: string[] = [];
const streaming = new Set<object>();
let active: Job | undefined;

/**
 * Download full-quality films ahead of their chapters, one at a time and in the
 * order asked for. A film held in memory seeks without touching the network.
 */
export function prefetchFilm(url: string) {
  if (jobs.has(url) || queue.includes(url)) return;
  queue.push(url);
  next();
}

/** While a film on screen is still streaming, it gets the whole connection. */
export function reserveConnection(owner: object, busy: boolean) {
  if (busy) streaming.add(owner);
  else if (streaming.delete(owner)) next();
}

/**
 * Hand over a film for a chapter that is about to show. Returns nothing if it is
 * not downloaded and will not be in a moment: stream it instead, right away.
 */
export async function takeFilm(url: string): Promise<Blob | undefined> {
  const waiting = queue.indexOf(url);
  if (waiting >= 0) queue.splice(waiting, 1);
  const job = jobs.get(url);
  if (!job) return undefined;
  if (!job.blob) {
    const speed = job.received / Math.max(1, performance.now() - job.began);
    if (!job.total || !speed || (job.total - job.received) / speed > WORTH_WAITING) {
      job.controller.abort();
      return undefined;
    }
    await job.done;
  }
  return job.blob;
}

function next() {
  if (active || streaming.size) return;
  const url = queue.shift();
  if (!url) return;
  const job: Job = { url, controller: new AbortController(), done: Promise.resolve(), began: performance.now(), received: 0, total: 0 };
  jobs.set(url, job);
  active = job;
  job.done = download(job).catch(() => {
    // Forget failures and cancellations, so the film can be asked for again.
    jobs.delete(url);
  }).finally(() => { active = undefined; next(); });
}

async function download(job: Job) {
  const response = await fetch(job.url, { signal: job.controller.signal, priority: "low" });
  if (!response.ok || !response.body) throw new Error("Video unavailable");
  job.total = Number(response.headers.get("content-length"));
  job.began = performance.now();
  const parts: BlobPart[] = [];
  const reader = response.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    job.received += value.byteLength;
  }
  job.blob = new Blob(parts, { type: "video/mp4" });
}
