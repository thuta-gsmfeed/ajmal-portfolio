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
  const exports = {}, state = { now: 0, requests: [] };
  vm.runInNewContext(source, {
    exports, AbortController, performance: { now: () => state.now },
    fetch: (url, { signal }) => new Promise((resolve, reject) => {
      signal.addEventListener("abort", () => reject(new Error("Aborted")));
      state.requests.push({ url, signal, fail: () => reject(new Error("Offline")),
        finish: (ms = 1000, size = 1e6) => resolve({ ok: true, blob: async () => { state.now += ms; return { url, size }; } }) });
    }),
  });
  const urls = () => state.requests.map(request => request.url);
  return { ...exports, state, urls };
}

test("lite films download once each, one at a time, in page order", async () => {
  const app = harness();
  const [first, again] = [app.loadLite("/a.mp4"), app.loadLite("/a.mp4")];
  app.loadLite("/b.mp4");
  assert.deepEqual(app.urls(), ["/a.mp4"]);
  app.state.requests[0].finish();
  assert.equal(await first, await again);
  await settle();
  assert.deepEqual(app.urls(), ["/a.mp4", "/b.mp4"]);
});
test("a chapter the visitor jumps to interrupts the queue, which then resumes", async () => {
  const app = harness();
  const [a, b, c] = ["/a.mp4", "/b.mp4", "/c.mp4"].map(url => app.loadLite(url));
  assert.equal(app.loadLite("/c.mp4", true), c);
  assert.equal(app.state.requests[0].signal.aborted, true);
  assert.deepEqual(app.urls(), ["/a.mp4", "/c.mp4"]);
  app.state.requests[1].finish(); assert.equal((await c).url, "/c.mp4"); await settle();
  app.state.requests[2].finish(); assert.equal((await a).url, "/a.mp4"); await settle();
  app.state.requests[3].finish(); assert.equal((await b).url, "/b.mp4");
  assert.deepEqual(app.urls(), ["/a.mp4", "/c.mp4", "/a.mp4", "/b.mp4"]);
});
test("asking urgently for the film already downloading does not restart it", async () => {
  const app = harness();
  app.loadLite("/a.mp4"); app.loadLite("/a.mp4", true);
  assert.equal(app.state.requests[0].signal.aborted, false);
  assert.deepEqual(app.urls(), ["/a.mp4"]);
});
test("a failed film does not hold up the others and can be retried", async () => {
  const app = harness(), a = app.loadLite("/a.mp4"), b = app.loadLite("/b.mp4");
  app.state.requests[0].fail(); await assert.rejects(a); await settle();
  app.state.requests[1].finish(); await b;
  app.loadLite("/a.mp4"); await settle();
  assert.deepEqual(app.urls(), ["/a.mp4", "/b.mp4", "/a.mp4"]);
});
test("upgrades wait for every requested lite film", async () => {
  const app = harness(); let idle = false;
  app.loadLite("/a.mp4"); app.loadLite("/b.mp4");
  void app.liteIdle().then(() => { idle = true; });
  app.state.requests[0].finish(); await settle(); assert.equal(idle, false);
  app.state.requests[1].finish(); await settle(); assert.equal(idle, true);
  await app.liteIdle();
});
test("measured speed decides on the sharper film without the Network Information API", async () => {
  const at = async ms => { const app = harness(), film = app.loadLite("/a.mp4"); app.state.requests[0].finish(ms); await film; return app.canUpgrade; };
  const slow = await at(5000), fast = await at(1000); // 1.6 and 8 Mbps
  assert.equal(slow(false), false);
  assert.equal(fast(false), true);
  assert.equal(fast(true), false, "large landscape films need more");
  assert.equal(fast(false, { saveData: true }), false);
  assert.equal(fast(false, { effectiveType: "3g" }), false);
});
