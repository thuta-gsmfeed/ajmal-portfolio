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
  const exports = {}, requests = [], clock = { now: 0 };
  vm.runInNewContext(source, {
    exports, AbortController, Blob, performance: { now: () => clock.now },
    fetch: async (url, { signal }) => {
      let controller;
      const body = new ReadableStream({ start: c => { controller = c; } });
      signal.addEventListener("abort", () => controller.error(new Error("Aborted")));
      requests.push({ url, signal, fail: () => controller.error(new Error("Offline")),
        send: async (bytes, ms, end = false) => { clock.now += ms; controller.enqueue(new Uint8Array(bytes)); if (end) controller.close(); await settle(); } });
      return { ok: true, body, headers: { get: () => "1000" } };
    },
  });
  return { ...exports, requests, urls: () => requests.map(request => request.url) };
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
test("a failed download does not hold up the others and can be retried", async () => {
  const app = harness(); app.prefetchFilm("/a"); app.prefetchFilm("/b"); await settle();
  app.requests[0].fail(); await settle(); await settle();
  await app.requests[1].send(1000, 10, true); await settle();
  app.prefetchFilm("/a"); await settle();
  assert.deepEqual(app.urls(), ["/a", "/b", "/a"]);
});
