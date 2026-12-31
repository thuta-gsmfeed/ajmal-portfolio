import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = ts.transpileModule(await readFile(new URL("../src/scroll-film/lib/film-tiers.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const settle = () => new Promise(resolve => setImmediate(resolve));
/** Files are 1000 bytes; send() delivers bytes after some fake milliseconds. */
function harness() {
  const exports = {}, requests = [], clock = { now: 0 }, timers = new Set();
  vm.runInNewContext(source, {
    exports, setTimeout: (run, ms) => { const timer = { run, at: clock.now + ms }; timers.add(timer); return timer; }, clearTimeout: timer => timers.delete(timer), AbortController, Blob, performance: { now: () => clock.now },
    fetch: async (url, { signal }) => {
      let controller;
      const body = new ReadableStream({ start: c => { controller = c; } });
      signal.addEventListener("abort", () => controller.error(new Error("Aborted")));
      requests.push({ url, signal, fail: () => controller.error(new Error("Offline")),
        send: async (bytes, ms, end = false) => { clock.now += ms; controller.enqueue(new Uint8Array(bytes)); if (end) controller.close(); await settle(); } });
      return { ok: true, body, headers: { get: () => "1000" } };
    },
  });
  const wait = async ms => { clock.now += ms; for (const timer of [...timers]) if (timer.at <= clock.now) { timers.delete(timer); timer.run(); } for (let i = 0; i < 4; i++) await settle(); };
  return { ...exports, requests, wait, urls: () => requests.map(request => request.url) };
}

test("films download once each, one at a time and in order", async () => {
  const app = harness();
  app.prefetchFilm("/a"); app.prefetchFilm("/b"); app.prefetchFilm("/a"); await settle();
  assert.deepEqual(app.urls(), ["/a"]);
  await app.requests[0].send(1000, 100, true); await settle();
  assert.deepEqual(app.urls(), ["/a", "/b"]);
  assert.equal((await app.takeFilm("/a")).size, 1000);
});
test("a film that is nearly here is worth waiting for; otherwise it is streamed", async () => {
  const near = harness(); near.prefetchFilm("/a"); await settle();
  await near.requests[0].send(900, 900); // 100 ms left
  const film = near.takeFilm("/a");
  await near.requests[0].send(100, 100, true);
  assert.equal((await film).size, 1000);

  const far = harness(); far.prefetchFilm("/a"); far.prefetchFilm("/b"); await settle();
  await far.requests[0].send(100, 1000); // 9 s left
  assert.equal(await far.takeFilm("/a"), undefined);
  assert.equal(far.requests[0].signal.aborted, true, "do not download the same film twice");
  await settle(); await settle();
  assert.deepEqual(far.urls(), ["/a", "/b"], "the next chapter carries on");
  assert.equal(await far.takeFilm("/never"), undefined);
});
test("a film streaming on screen holds back the next download", async () => {
  const app = harness(), video = {};
  app.reserveConnection(video, true); app.prefetchFilm("/a"); await settle();
  assert.deepEqual(app.urls(), []);
  app.reserveConnection(video, false); await settle();
  assert.deepEqual(app.urls(), ["/a"]);
});
test("a failed download does not hold up the others and is tried again", async () => {
  const app = harness(); app.prefetchFilm("/a"); app.prefetchFilm("/b"); await settle();
  app.requests[0].fail(); await settle(); await settle();
  await app.requests[1].send(1000, 10, true); await settle(); await settle();
  assert.deepEqual(app.urls(), ["/a", "/b", "/a"]);
  await app.requests[2].send(1000, 10, true);
  assert.equal((await app.takeFilm("/a")).size, 1000);
});
test("a silent connection is given up and the film is downloaded again", async () => {
  const app = harness(); app.prefetchFilm("/a"); await settle();
  await app.requests[0].send(500, 100);
  await app.wait(5000); assert.equal(app.requests.length, 1, "slow is not dead");
  await app.wait(1500); assert.equal(app.requests[0].signal.aborted, true);
  assert.deepEqual(app.urls(), ["/a", "/a"]);
});
test("after the browser returns, a dead download restarts quickly and lost films come back", async () => {
  const app = harness(); app.prefetchFilm("/a"); await settle();
  app.resumeDownloads(); await app.wait(2100);
  assert.deepEqual(app.urls(), ["/a", "/a"]);
  await app.wait(6100); await app.wait(6100);
  const given = app.urls().length;
  await app.wait(60000); assert.equal(app.urls().length, given, "no endless retries while offline");
  app.resumeDownloads(); await settle();
  assert.equal(app.urls().length, given + 1);
});
test("a cut-off download is never handed over as a whole film", async () => {
  const app = harness(); app.prefetchFilm("/a"); await settle();
  await app.requests[0].send(400, 100, true); await settle();
  assert.equal(await app.takeFilm("/a"), undefined);
});
