import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = ts.transpileModule(await readFile(new URL("../src/scroll-film/lib/film-tiers.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const settle = () => new Promise(resolve => setImmediate(resolve));
function harness() {
  const exports = {}, requests = [];
  vm.runInNewContext(source, {
    exports, AbortController,
    fetch: (url, { signal }) => new Promise((resolve, reject) => {
      signal.addEventListener("abort", () => reject(new Error("Aborted")));
      requests.push({ url, signal, fail: () => reject(new Error("Offline")), finish: () => resolve({ ok: true, blob: async () => ({ url }) }) });
    }),
  });
  const { loadFilm, ARRIVAL, LITE, FULL_WANTED, FULL } = exports;
  return { loadFilm, ARRIVAL, LITE, FULL_WANTED, FULL, requests, urls: () => requests.map(request => request.url),
    finish: async index => { requests[index].finish(); await settle(); } };
}

test("films download once each, one at a time, in page order", async () => {
  const app = harness();
  const [first, again] = [app.loadFilm("/a", app.LITE), app.loadFilm("/a", app.LITE)];
  app.loadFilm("/b", app.LITE);
  assert.deepEqual(app.urls(), ["/a"]);
  await app.finish(0);
  assert.equal(await first, await again);
  assert.deepEqual(app.urls(), ["/a", "/b"]);
});
test("every stand-in arrives before full quality, and the current chapter's full film comes first", async () => {
  const app = harness();
  app.loadFilm("/a", app.LITE); app.loadFilm("/A", app.FULL); app.loadFilm("/B", app.FULL);
  app.loadFilm("/b", app.LITE); app.loadFilm("/B", app.FULL_WANTED);
  for (let i = 0; i < 4; i++) await app.finish(i);
  assert.deepEqual(app.urls(), ["/a", "/b", "/B", "/A"]);
});
test("a chapter the visitor jumps to interrupts the queue, which then resumes", async () => {
  const app = harness();
  const a = app.loadFilm("/a", app.LITE), c = app.loadFilm("/c", app.LITE);
  assert.equal(app.loadFilm("/c", app.ARRIVAL), c);
  assert.equal(app.requests[0].signal.aborted, true);
  await app.finish(1); assert.equal((await c).url, "/c");
  await app.finish(2); assert.equal((await a).url, "/a");
  assert.deepEqual(app.urls(), ["/a", "/c", "/a"]);
});
test("arriving at the film already downloading does not restart it", () => {
  const app = harness();
  app.loadFilm("/a", app.LITE); app.loadFilm("/a", app.ARRIVAL);
  assert.equal(app.requests[0].signal.aborted, false);
  assert.deepEqual(app.urls(), ["/a"]);
});
test("a failed film does not hold up the others and can be retried", async () => {
  const app = harness(), a = app.loadFilm("/a", app.LITE), b = app.loadFilm("/b", app.LITE);
  app.requests[0].fail(); await assert.rejects(a); await settle();
  await app.finish(1); await b;
  app.loadFilm("/a", app.LITE); await settle();
  assert.deepEqual(app.urls(), ["/a", "/b", "/a"]);
});
