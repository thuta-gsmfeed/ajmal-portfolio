type Job = { url: string; controller: AbortController; done: Promise<void>; blob?: Blob; began: number; received: number; total: number; taken?: boolean; timer?: ReturnType<typeof setTimeout> };

/** Longest wait, in milliseconds, for a download that is about to finish. */
const WORTH_WAITING = 3000;
/** A download that receives nothing for this long is dead: start it again. */
const SILENT = 6000;
const MAX_TRIES = 3;

const jobs = new Map<string, Job>();
const queue: string[] = [];
const tries = new Map<string, number>();
const lost: string[] = [];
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

/**
 * Back from the background, or online again: allow failed films another round,
 * and restart the current download if it did not survive.
 */
export function resumeDownloads() {
  tries.clear();
  if (active) watch(active, 2000);
  for (const url of lost.splice(0)) prefetchFilm(url);
  next();
}

/** Whether a film is in memory, so it can be shown without any network. */
export const filmReady = (url: string) => !!jobs.get(url)?.blob;

/** Drop a film whose data turned out to be unusable, so it is streamed instead. */
export function forgetFilm(url: string) {
  if (jobs.get(url)?.blob) jobs.delete(url);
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
      job.taken = true;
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
    if (job.taken) return;
    const count = (tries.get(url) ?? 0) + 1;
    tries.set(url, count);
    // Films after this one go first; a connection that is down waits for resume.
    if (count < MAX_TRIES) queue.push(url); else lost.push(url);
  }).finally(() => { clearTimeout(job.timer); active = undefined; next(); });
}

function watch(job: Job, patience = SILENT) {
  clearTimeout(job.timer);
  job.timer = setTimeout(() => job.controller.abort(), patience);
}

async function download(job: Job) {
  watch(job);
  const response = await fetch(job.url, { signal: job.controller.signal, priority: "low" });
  if (!response.ok || !response.body) throw new Error("Video unavailable");
  job.total = Number(response.headers.get("content-length"));
  job.began = performance.now();
  const parts: BlobPart[] = [];
  const reader = response.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    watch(job);
    parts.push(value);
    job.received += value.byteLength;
  }
  if (job.total && job.received < job.total) throw new Error("Video incomplete");
  job.blob = new Blob(parts, { type: "video/mp4" });
}
