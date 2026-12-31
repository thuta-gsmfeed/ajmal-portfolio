import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
const source = ts.transpileModule(await readFile(new URL("../src/components/layout/SmoothScroll.tsx", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
function harness(reduced = false, touch = false) {
  const exports = {}, ticker = new Set(), scroller = { lenis: null }, instances = [];
  let cleanup, pathname = "/";
  class Lenis {
    constructor(options) { this.options = options; this.handlers = new Map(); instances.push(this); }
    on(name, fn) { this.handlers.set(name, fn); }
    off(name) { this.handlers.delete(name); }
    raf(ms) { this.time = ms; }
    resize() {}
    destroy() { this.destroyed = true; }
  }
  vm.runInNewContext(source, {
    exports, window: new EventTarget(), document: { fonts: { ready: Promise.resolve() } },
    require: name => name === "react" ? { useLayoutEffect: fn => { cleanup = fn(); } }
      : name === "next/navigation" ? { usePathname: () => pathname }
      : name === "lenis" ? { default: Lenis }
      : name.endsWith("/hooks") ? { useReducedMotion: () => reduced, useTouchDevice: () => touch }
      : name.endsWith("/scroll") ? { scroller, cancelNavigation() {} }
      : { gsap: { ticker: { add: fn => ticker.add(fn), remove: fn => ticker.delete(fn), lagSmoothing() {} } }, ScrollTrigger: { update() {}, refresh() {} } },
  });
  return { exports, ticker, scroller, instances, cleanup: () => cleanup?.(), route: value => { pathname = value; exports.default(); } };
}
test("one ticker drives Lenis, with complete cleanup before the next route", async () => {
  const app = harness(); app.route("/");
  assert.equal(app.ticker.size, 1); assert.equal(app.scroller.lenis, app.instances[0]);
  const first = app.instances[0];
  assert.equal(first.options.lerp, 0.1); assert.equal(first.options.autoRaf, false);
  assert.equal(first.options.syncTouch, false); assert.equal(first.options.anchors, true);
  [...app.ticker][0](2); assert.equal(first.time, 2000);
  app.cleanup(); assert.equal(app.ticker.size, 0); assert.equal(first.handlers.size, 0);
  assert.equal(first.destroyed, true); assert.equal(app.scroller.lenis, null);
  app.route("/work/coolmix"); assert.equal(app.ticker.size, 1);
  assert.notEqual(app.scroller.lenis, first); app.cleanup(); await Promise.resolve();
});
test("reduced motion creates neither smooth scrolling nor a ticker", () => {
  const app = harness(true); app.route("/");
  assert.equal(app.instances.length, 0); assert.equal(app.ticker.size, 0);
});
test("touch devices use native scrolling without a Lenis instance or ticker", () => {
  const app = harness(false, true); app.route("/");
  assert.equal(app.instances.length, 0); assert.equal(app.ticker.size, 0);
  assert.equal(app.scroller.lenis, null);
});
