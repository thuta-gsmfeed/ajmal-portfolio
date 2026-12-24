/* global VERSION */
/* Standalone service worker; the build injects a content-based cache version. */
const PREFIX = "gholzad-film-";
const VIDEO_CACHE = `${PREFIX}${VERSION}-video`;
const ASSET_CACHE = `${PREFIX}${VERSION}-assets`;
const PAGE_CACHE = `${PREFIX}${VERSION}-pages`;
const OWN_CACHES = [VIDEO_CACHE, ASSET_CACHE, PAGE_CACHE];
const VIDEO_LIMIT = 96 * 1024 * 1024;
const ASSET_LIMIT = 24 * 1024 * 1024;
const videoPath = /^\/media\/(?:(?:journey|founder|truck-v4|yacht-company|gsmfeed-intro)(?:-m)?\.(?:mp4|webm)|gsmfeed(?:%20| )intro\.webm)$/;
const queue = [];
const tasks = new Map();
let active = null;
let focused = "";
let paused = false;

function allowed(url) {
  return url.origin === self.location.origin && (
    videoPath.test(url.pathname) ||
    /^\/(media|brand|data|vendor|images)\//.test(url.pathname) ||
    /^\/_next\/static\//.test(url.pathname)
  );
}

async function store(name, url, response) {
  if (response.status !== 200 || /no-store/i.test(response.headers.get("Cache-Control") || "")) return false;
  const limit = name === VIDEO_CACHE ? VIDEO_LIMIT : ASSET_LIMIT;
  const size = Number(response.headers.get("Content-Length")) || 0;
  if (size > limit) return false;
  // Clone before the first await: the browser may immediately consume its copy.
  const copy = response.clone();
  const cache = await caches.open(name);
  const keys = await cache.keys();
  const entries = await Promise.all(keys.map(async key => ({ key, size: Number((await cache.match(key))?.headers.get("Content-Length")) || 0 })));
  let total = entries.reduce((sum, entry) => sum + entry.size, 0);
  while (entries.length && (total + size > limit || entries.length >= (name === VIDEO_CACHE ? 10 : name === PAGE_CACHE ? 2 : 160))) {
    const entry = entries.shift();
    total -= entry.size;
    await cache.delete(entry.key);
  }
  try {
    await cache.put(url, copy);
    return true;
  } catch {
    // Storage can be disabled or evicted by the browser. Playback still works.
    return false;
  }
}

function enqueue(url, foreground = false) {
  const existing = tasks.get(url);
  if (existing) {
    existing.foreground ||= foreground;
    if (foreground && existing !== active) {
      const index = queue.indexOf(existing);
      if (index >= 0) queue.splice(index, 1);
      queue.unshift(existing);
    }
    return existing;
  }
  let resolve, reject;
  const response = new Promise((yes, no) => { resolve = yes; reject = no; });
  // Background jobs may have no consumer waiting for headers.
  response.catch(() => {});
  const task = { url, foreground, response, resolve, reject, controller: new AbortController() };
  tasks.set(url, task);
  if (foreground) queue.unshift(task); else queue.push(task);
  return task;
}

async function pump() {
  if (active) return;
  const index = queue.findIndex(task => !paused || task.foreground);
  if (index < 0) return;
  const task = queue.splice(index, 1)[0];
  active = task;
  try {
    const name = videoPath.test(new URL(task.url).pathname) ? VIDEO_CACHE : ASSET_CACHE;
    const cached = await (await caches.open(name)).match(task.url);
    if (cached) task.resolve(cached);
    else {
      // Fetch a complete 200 response, never store a browser's partial 206.
      const immutable = new URL(task.url).pathname.startsWith("/_next/static/");
      const response = await fetch(task.url, { signal: task.controller.signal, credentials: "same-origin", cache: immutable ? "force-cache" : "no-cache" });
      if (response.status !== 200) throw new Error(`Media request returned ${response.status}`);
      task.resolve(response);
      if (!await store(name, task.url, response)) await response.arrayBuffer();
    }
  } catch (error) {
    task.reject(error);
  } finally {
    tasks.delete(task.url);
    active = null;
    if (task.controller.signal.aborted && task.url !== focused) enqueue(task.url);
  }
  // Completion, not scrolling, advances the background queue.
  await pump();
}

/** Parse single byte ranges, including Safari's bytes=0-1 probe. */
function byteRange(header, size) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header);
  if (!match || (!match[1] && !match[2])) return null;
  let start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  let end = match[1] && match[2] ? Number(match[2]) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || (!match[1] && Number(match[2]) === 0) || start >= size || start > end) return null;
  start = Math.max(0, start);
  end = Math.min(end, size - 1);
  return { start, end };
}

async function partialResponse(response, header) {
  if (!header) return response;
  // Multi-range requests are uncommon for video; a full 200 may ignore Range.
  if (header.includes(",")) return response;
  let size = Number(response.headers.get("Content-Length"));
  if (!size) {
    const blob = await response.blob();
    size = blob.size;
    response = new Response(blob, { headers: response.headers });
  }
  const range = byteRange(header, size);
  if (!range) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
  const { start, end } = range;
  const reader = response.body.getReader();
  let position = 0;
  const body = new ReadableStream({
    async pull(controller) {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) { controller.close(); return; }
          const offset = position;
          position += value.byteLength;
          if (position <= start) continue;
          const chunk = value.subarray(Math.max(0, start - offset), Math.min(value.byteLength, end + 1 - offset));
          if (chunk.byteLength) controller.enqueue(chunk);
          if (position > end) {
            controller.close();
            // Do not await tee cancellation: the cache branch is still reading.
            void reader.cancel().catch(() => {});
          }
          return;
        }
      } catch (error) { controller.error(error); }
    },
    cancel() { void reader.cancel().catch(() => {}); },
  });
  const headers = new Headers(response.headers);
  headers.delete("Content-Encoding");
  headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  headers.set("Content-Length", String(end - start + 1));
  headers.set("Accept-Ranges", "bytes");
  return new Response(body, { status: 206, statusText: "Partial Content", headers });
}

async function serveVideo(request) {
  try {
    const cached = await (await caches.open(VIDEO_CACHE)).match(request.url, { ignoreVary: true });
    if (cached) return partialResponse(cached, request.headers.get("Range"));
    // A seek near the end must not download every preceding byte. Keep native
    // range streaming independent of speculative full-file cache downloads.
    if (request.headers.has("Range")) return fetch(request);
    const task = enqueue(request.url, request.url === focused);
    void pump();
    return partialResponse((await task.response).clone(), request.headers.get("Range"));
  } catch {
    // Unsupported storage, interrupted downloads and offline misses fall back.
    return fetch(request);
  }
}

self.addEventListener("install", () => { self.skipWaiting(); });
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(name => name.startsWith(PREFIX) && !OWN_CACHES.includes(name)).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener("message", event => {
  const message = event.data;
  if (message?.type === "WARM_MEDIA" && Array.isArray(message.urls)) {
    for (const value of message.urls.slice(0, 200)) {
      try { const url = new URL(value, self.location.origin); if (allowed(url)) enqueue(url.href); } catch {}
    }
    paused = !!message.paused;
    event.waitUntil(pump());
  } else if (message?.type === "FOCUS_MEDIA") {
    const url = new URL(message.url, self.location.origin);
    if (!videoPath.test(url.pathname) || url.origin !== self.location.origin) return;
    focused = url.href;
    event.waitUntil((async () => {
      try {
        if (await (await caches.open(VIDEO_CACHE)).match(url.href)) return;
      } catch {}
      const task = enqueue(url.href, true);
      if (active && active !== task) {
        // Yield a speculative download to the section the visitor skipped to.
        active.controller.abort();
      }
      await pump();
    })());
  } else if (message?.type === "PAUSE_MEDIA") {
    paused = !!message.paused;
    if (!paused) event.waitUntil(pump());
  } else if (message?.type === "MEDIA_STATUS") {
    event.ports[0]?.postMessage({ version: VERSION, active: active?.url ?? null, queued: queue.map(task => task.url) });
  }
});
self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (videoPath.test(url.pathname)) {
    event.respondWith(serveVideo(request));
  } else if (allowed(url)) {
    event.respondWith((async () => {
      try {
        const hit = await (await caches.open(ASSET_CACHE)).match(request);
        if (hit) return hit;
      } catch {}
      const response = await fetch(request);
      event.waitUntil(store(ASSET_CACHE, request.url, response).catch(() => {}));
      return response;
    })());
  } else if (request.mode === "navigate" && url.pathname === "/" && !url.search) {
    // Always get fresh HTML online; use the saved page only when offline.
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        event.waitUntil(store(PAGE_CACHE, request.url, response).catch(() => {}));
        return response;
      } catch {
        const cached = await (await caches.open(PAGE_CACHE)).match(request);
        return cached || Response.error();
      }
    })());
  }
});
