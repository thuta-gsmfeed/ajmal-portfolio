import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const source = await readFile(new URL("../src/scroll-film/worker/media-cache.js", import.meta.url), "utf8");
const origin = "https://portfolio.test";
const url = name => `${origin}/media/${name}.mp4`;
const media = (body = "0123456789") => new Response(body, { headers: { "Content-Length": String(body.length), "Content-Type": "video/mp4" } });
const turn = () => new Promise(resolve => setTimeout(resolve, 0));

function harness(fetch = async () => media()) {
  const handlers = {};
  const stores = new Map();
  const caches = {
    async keys() { return [...stores.keys()]; },
    async delete(name) { return stores.delete(name); },
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const entries = stores.get(name);
      const key = request => typeof request === "string" ? request : request.url;
      return {
        async keys() { return [...entries.keys()].map(value => new Request(value)); },
        async match(request) { return entries.get(key(request))?.clone(); },
        async delete(request) { return entries.delete(key(request)); },
        async put(request, response) {
          const bytes = await response.arrayBuffer();
          entries.set(key(request), new Response(bytes, { status: response.status, headers: response.headers }));
        },
      };
    },
  };
  const context = vm.createContext({
    VERSION: "test-v1", caches, fetch, URL, Request, Response, Headers,
    AbortController, ReadableStream, console,
    self: { location: new URL(origin), addEventListener: (type, listener) => { handlers[type] = listener; }, skipWaiting() {}, clients: { async claim() {} } },
  });
  vm.runInContext(source, context);
  const api = vm.runInContext("({ byteRange, partialResponse, serveVideo, store, VIDEO_CACHE, ASSET_CACHE, PAGE_CACHE })", context);
  function message(data) {
    const promises = [];
    handlers.message({ data, ports: [], waitUntil: promise => promises.push(promise) });
    return Promise.all(promises);
  }
  return { ...api, handlers, caches, message };
}

test("range parser handles browser probes, open ranges, suffixes and invalid ranges", () => {
  const { byteRange } = harness();
  for (const [header, expected] of [["bytes=0-1", [0, 1]], ["bytes=5-", [5, 9]], ["bytes=-3", [7, 9]], ["bytes=4-999", [4, 9]], ["bytes=-999", [0, 9]]]) {
    const range = byteRange(header, 10);
    assert.deepEqual([range.start, range.end], expected);
  }
  for (const header of ["bytes=10-", "bytes=7-2", "bytes=-0", "bytes=-", "garbage", "bytes=0-1,4-5"]) assert.equal(byteRange(header, 10), null);
});

test("range response contains exactly the requested bytes and correct headers", async () => {
  const { partialResponse } = harness();
  for (const [header, expected, range] of [["bytes=0-1", "01", "bytes 0-1/10"], ["bytes=5-", "56789", "bytes 5-9/10"], ["bytes=-3", "789", "bytes 7-9/10"]]) {
    const response = await partialResponse(media(), header);
    assert.equal(response.status, 206);
    assert.equal(response.headers.get("Content-Range"), range);
    assert.equal(response.headers.get("Content-Length"), String(expected.length));
    assert.equal(await response.text(), expected);
  }
  const invalid = await partialResponse(media(), "bytes=100-");
  assert.equal(invalid.status, 416);
  assert.equal(invalid.headers.get("Content-Range"), "bytes */10");
});

test("queue waits for the entire first body before automatically fetching the next video", async () => {
  let finish;
  const calls = [];
  const first = new Response(new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode("01")); finish = () => { controller.enqueue(new TextEncoder().encode("23456789")); controller.close(); }; } }), { headers: { "Content-Length": "10" } });
  const app = harness(async value => { calls.push(value); return calls.length === 1 ? first : media(); });
  const done = app.message({ type: "WARM_MEDIA", urls: [url("journey"), url("founder"), url("truck-v4")] });
  await turn();
  assert.deepEqual(calls, [url("journey")]);
  finish();
  await done;
  assert.deepEqual(calls, [url("journey"), url("founder"), url("truck-v4")]);
  const cache = await app.caches.open(app.VIDEO_CACHE);
  assert.equal(await (await cache.match(url("journey"))).text(), "0123456789");
});

test("skip-ahead takes priority and interrupted work resumes later", async () => {
  const calls = [];
  let aborted = false;
  const app = harness(async (value, options) => {
    calls.push(value);
    if (calls.length === 1) return new Promise((resolve, reject) => options.signal.addEventListener("abort", () => { aborted = true; reject(new Error("aborted")); }));
    return media();
  });
  const done = app.message({ type: "WARM_MEDIA", urls: [url("journey"), url("founder"), url("truck-v4")] });
  await turn();
  await app.message({ type: "FOCUS_MEDIA", url: url("truck-v4") });
  await done;
  assert.equal(aborted, true);
  assert.deepEqual(calls, [url("journey"), url("truck-v4"), url("founder"), url("journey")]);
});

test("concurrent seek requests share one full download and can stream before it finishes", async () => {
  let finish;
  let calls = 0;
  const response = new Response(new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode("01234")); finish = () => { controller.enqueue(new TextEncoder().encode("56789")); controller.close(); }; } }), { headers: { "Content-Length": "10" } });
  const app = harness(async () => { calls++; return response; });
  const first = await app.serveVideo(new Request(url("journey"), { headers: { Range: "bytes=0-1" } }));
  assert.equal(await first.text(), "01");
  const second = await app.serveVideo(new Request(url("journey"), { headers: { Range: "bytes=2-4" } }));
  assert.equal(await second.text(), "234");
  assert.equal(calls, 1);
  finish();
  await turn();
});

test("repeat visits and offline seeks use the complete cached video without network", async () => {
  const app = harness(async () => { throw new Error("offline"); });
  await (await app.caches.open(app.VIDEO_CACHE)).put(url("journey"), media());
  const response = await app.serveVideo(new Request(url("journey"), { headers: { Range: "bytes=6-8" } }));
  assert.equal(response.status, 206);
  assert.equal(await response.text(), "678");
});

test("a failed background download does not block the rest of the queue", async () => {
  const calls = [];
  const app = harness(async value => { calls.push(value); if (calls.length === 1) throw new Error("network"); return media(); });
  await app.message({ type: "WARM_MEDIA", urls: [url("journey"), url("founder")] });
  assert.deepEqual(calls, [url("journey"), url("founder")]);
});

test("background work pauses but the visible section may still load", async () => {
  const calls = [];
  const app = harness(async value => { calls.push(value); return media(); });
  await app.message({ type: "WARM_MEDIA", paused: true, urls: [url("journey"), url("founder")] });
  assert.deepEqual(calls, []);
  await app.message({ type: "FOCUS_MEDIA", url: url("founder") });
  assert.deepEqual(calls, [url("founder")]);
  await app.message({ type: "PAUSE_MEDIA", paused: false });
  assert.deepEqual(calls, [url("founder"), url("journey")]);
});

test("worker leaves API, third-party requests and non-GET requests alone", () => {
  const app = harness();
  for (const request of [new Request(`${origin}/api/contact`), new Request("https://other.test/media/journey.mp4"), new Request(url("journey"), { method: "POST" })]) {
    let handled = false;
    app.handlers.fetch({ request, respondWith() { handled = true; } });
    assert.equal(handled, false);
  }
});

test("cache upgrades remove only this site's outdated cache versions", async () => {
  const app = harness();
  await app.caches.open("another-app-cache");
  await app.caches.open("gholzad-film-old-video");
  await app.caches.open(app.VIDEO_CACHE);
  let done;
  app.handlers.activate({ waitUntil(promise) { done = promise; } });
  await done;
  assert.deepEqual((await app.caches.keys()).sort(), ["another-app-cache", app.VIDEO_CACHE].sort());
});

test("subsequent background warm passes skip every file already cached", async () => {
  let calls = 0;
  const app = harness(async () => { calls++; return media(); });
  const message = { type: "WARM_MEDIA", urls: [url("journey"), url("founder")] };
  await app.message(message);
  await app.message(message);
  assert.equal(calls, 2);
});

test("cache budget evicts an older owned video instead of growing without a limit", async () => {
  const app = harness();
  const large = () => new Response("x", { headers: { "Content-Length": String(60 * 1024 * 1024) } });
  await app.store(app.VIDEO_CACHE, url("journey"), large());
  await app.store(app.VIDEO_CACHE, url("founder"), large());
  const cache = await app.caches.open(app.VIDEO_CACHE);
  assert.equal(await cache.match(url("journey")), undefined);
  assert.equal((await cache.match(url("founder"))).status, 200);
});

test("partial responses and no-store content are never saved as full files", async () => {
  const app = harness();
  assert.equal(await app.store(app.VIDEO_CACHE, url("journey"), new Response("01", { status: 206 })), false);
  assert.equal(await app.store(app.ASSET_CACHE, `${origin}/data/private`, new Response("private", { headers: { "Cache-Control": "no-store" } })), false);
});

test("range slicing works across streaming chunk boundaries", async () => {
  const app = harness();
  const response = new Response(new ReadableStream({ start(controller) {
    for (const chunk of ["012", "345", "6789"]) controller.enqueue(new TextEncoder().encode(chunk));
    controller.close();
  } }), { headers: { "Content-Length": "10" } });
  assert.equal(await (await app.partialResponse(response, "bytes=3-7")).text(), "34567");
});

test("cached supporting assets are served without fetching again", async () => {
  let calls = 0;
  const app = harness(async () => { calls++; return media(); });
  const request = new Request(`${origin}/brand/logo.svg`);
  async function visit() {
    let response;
    const writes = [];
    app.handlers.fetch({ request, respondWith(value) { response = value; }, waitUntil(value) { writes.push(value); } });
    await (await response).text();
    await Promise.all(writes);
  }
  await visit();
  await visit();
  assert.equal(calls, 1);
});

test("HTML stays fresh online and falls back to the saved page only when offline", async () => {
  let online = true;
  const app = harness(async () => { if (!online) throw new Error("offline"); return new Response("latest HTML"); });
  await (await app.caches.open(app.PAGE_CACHE)).put(`${origin}/`, new Response("old HTML"));
  async function visit() {
    let response;
    const writes = [];
    app.handlers.fetch({ request: { url: `${origin}/`, method: "GET", mode: "navigate" }, respondWith(value) { response = value; }, waitUntil(value) { writes.push(value); } });
    const text = await (await response).text();
    await Promise.all(writes);
    return text;
  }
  assert.equal(await visit(), "latest HTML");
  online = false;
  assert.equal(await visit(), "latest HTML");
});

test("the uploaded gsmfeed WebM filename supports full caching and byte-range seeks", async () => {
  let calls = 0;
  const app = harness(async () => { calls++; return media(); });
  const original = `${origin}/media/gsmfeed%20intro.webm?quality=original-v1`;
  await app.message({ type: "WARM_MEDIA", urls: [original] });
  const cached = await (await app.caches.open(app.VIDEO_CACHE)).match(original);
  assert.equal(cached.status, 200);
  const response = await app.serveVideo(new Request(original, { headers: { Range: "bytes=0-1" } }));
  assert.equal(response.status, 206);
  assert.equal(await response.text(), "01");
  assert.equal(calls, 1);
});
