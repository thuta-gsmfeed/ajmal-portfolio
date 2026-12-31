import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = ts.transpileModule(await readFile(new URL("../src/scroll-film/lib/prepare-video.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
function harness(fetch) {
  const exports = {}, revoked = [];
  let timeout;
  vm.runInNewContext(source, {
    exports, fetch, AbortController, DOMException,
    window: { setTimeout: fn => { timeout = fn; return 1; }, clearTimeout() {} },
    URL: { createObjectURL: () => "blob:prepared", revokeObjectURL: src => revoked.push(src) },
  });
  return { prepare: exports.prepareVideo, revoked, expire: () => timeout() };
}
test("prepared videos release their local URL and failures retain progressive playback", async () => {
  const cached = harness(async () => ({ ok: true, blob: async () => ({}) }));
  const ready = await cached.prepare("/truck.mp4", new AbortController().signal);
  assert.equal(ready.src, "blob:prepared"); ready.release();
  assert.deepEqual(cached.revoked, ["blob:prepared"]);
  const failed = harness(async () => { throw new Error("Offline"); });
  assert.equal((await failed.prepare("/truck.mp4", new AbortController().signal)).src, "/truck.mp4");
});
test("slow preparation falls back promptly; unmount abort never produces a stale source", async () => {
  const fetch = (_, { signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(new Error("Aborted")), { once: true }));
  const slow = harness(fetch);
  const ready = slow.prepare("/truck.mp4", new AbortController().signal); slow.expire();
  assert.equal((await ready).src, "/truck.mp4");
  const cancelled = harness(fetch), controller = new AbortController();
  const pending = cancelled.prepare("/truck.mp4", controller.signal); controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
});
test("progressive clients receive a native URL without downloading a disposable full copy", async () => {
  const app = harness(() => assert.fail("touch/slow clients must not start a blob download"));
  const ready = await app.prepare("/truck.mp4", new AbortController().signal, { progressive: true });
  assert.equal(ready.src, "/truck.mp4"); ready.release();
  assert.deepEqual(app.revoked, []);
  const cancelled = new AbortController(); cancelled.abort();
  await assert.rejects(app.prepare("/truck.mp4", cancelled.signal, { progressive: true }), { name: "AbortError" });
});
