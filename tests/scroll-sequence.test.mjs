import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = ts.transpileModule(await readFile(new URL("../src/scroll-film/components/ScrollSequence.tsx", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

test("mobile sequence loads near view, draws changed frames, crops, resizes and releases resources", async () => {
  const observers = [], frames = new Map(), requests = [], draws = [], bitmaps = [];
  let cleanup, nextFrame = 0, resized;
  const context = { fillRect() {}, drawImage: (...args) => draws.push(args) };
  const canvas = { clientWidth: 390, clientHeight: 844, width: 0, height: 0, style: {}, dataset: {}, getContext: () => context };
  const doc = new EventTarget(); doc.hidden = false;
  let refs = 0;
  const exports = {};
  vm.runInNewContext(source, {
    exports, AbortController, document: doc, window: { devicePixelRatio: 3 },
    requestAnimationFrame: fn => { frames.set(++nextFrame, fn); return nextFrame; },
    cancelAnimationFrame: id => frames.delete(id),
    IntersectionObserver: class { constructor(fn) { this.fn = fn; observers.push(this); } observe() {} disconnect() { this.disconnected = true; } },
    ResizeObserver: class { constructor(fn) { resized = fn; } observe() {} disconnect() {} },
    fetch: async (url, options) => { requests.push({ url, signal: options.signal }); return { ok: true, json: async () => ({ fps: 15, count: 40, offsets: Array.from({length:41},(_,i)=>i*10) }), blob: async () => ({ slice: () => ({}) }) }; },
    createImageBitmap: async () => { const bitmap = { width: 720, height: 406, closed: false, close() { this.closed = true; } }; bitmaps.push(bitmap); return bitmap; },
    require: name => name === "react" ? {
      forwardRef: fn => fn, useRef: value => ({ current: refs++ === 0 ? canvas : value }),
      useImperativeHandle: (ref, create) => { ref.current = create(); },
      useEffect: fn => { cleanup = fn(); },
    } : { jsx() {}, jsxs() {} },
  });
  const handle = {};
  exports.default({ name: "truck-v4", position: "50% 50%", fit: "cover" }, handle);
  assert.equal(requests.length, 0, "do not download distant chapters");
  observers[0].fn([{ isIntersecting: true }]);
  for (let i = 0; i < 150; i++) await Promise.resolve();
  assert.equal(requests.length, 2, "manifest and packed WebPs avoid per-frame network requests");
  observers[1].fn([{ isIntersecting: true }]);
  const tick = async () => { const work = [...frames.values()]; frames.clear(); work.forEach(fn => fn()); for (let i = 0; i < 5; i++) await Promise.resolve(); };
  await tick(); await tick();
  assert.equal(draws.length, 1);
  assert.equal(canvas.width, 585, "pixel ratio is capped at 1.5");
  assert.equal(canvas.height, 1266);
  assert.ok(draws[0][1] < 0, "landscape frame crops symmetrically on portrait canvas");
  await tick(); await tick();
  assert.equal(draws.length, 1, "stationary frame is not redrawn");
  handle.current.seek(1); await tick(); await tick();
  assert.equal(canvas.dataset.frame, "15");
  handle.current.seek(0); await tick(); await tick();
  assert.equal(canvas.dataset.frame, "0", "reverse scroll returns to the same source frame");
  canvas.clientWidth = 430; resized(); await tick();
  assert.equal(canvas.width, 645);
  handle.current.seek(20 / 15);
  const pendingDecode = tick();
  handle.current.seek(25 / 15);
  await pendingDecode; await tick();
  assert.equal(canvas.dataset.frame, "20", "a moving target still paints the closest newly decoded frame");
  for (let i = 1; i < 35; i++) { handle.current.seek(i / 15); await tick(); await tick(); }
  assert.ok(bitmaps.filter(bitmap => !bitmap.closed).length <= 12);
  observers[1].fn([{ isIntersecting: false }]);
  assert.equal(frames.size, 0, "offscreen loop stops");
  assert.ok(bitmaps.every(bitmap => bitmap.closed));
  cleanup();
  assert.ok(requests.every(request => request.signal.aborted));
  assert.ok(observers.every(observer => observer.disconnected));
});
