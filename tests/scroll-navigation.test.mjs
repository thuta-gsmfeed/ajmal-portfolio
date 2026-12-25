import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = ts.transpileModule(await readFile(new URL("../src/scroll-film/lib/scroll.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;

test("chapter skips land directly, suppress entry autoplay and settle scrubbed scenes", () => {
  const exports = {};
  const calls = [];
  const frames = new Map();
  let frameId = 0;
  const trigger = {
    progress: 0.65,
    getTween: () => ({ pause: () => calls.push("pause scrub") }),
    animation: { totalProgress: value => calls.push(["settle", value]) },
  };
  const window = {
    scrollY: 100, innerHeight: 1000,
    dispatchEvent: event => calls.push(event.type),
    matchMedia: () => ({ matches: false }),
  };
  vm.runInNewContext(source, {
    exports, Event, window,
    requestAnimationFrame: callback => { frames.set(++frameId, callback); return frameId; },
    cancelAnimationFrame: id => frames.delete(id),
    document: { documentElement: { scrollHeight: 20000 } },
    require: () => ({
      gsap: { to: () => assert.fail("Skipping must not animate through other chapters") },
      ScrollTrigger: {
        update: () => assert.equal(exports.scroller.navigating, true),
        getAll: () => [trigger],
      },
    }),
  });
  exports.scroller.lenis = {
    scrollTo: (target, options) => {
      assert.equal(exports.scroller.navigating, true);
      assert.equal(options.immediate, true);
      window.scrollY = target;
    },
    start: () => calls.push("resume"),
    stop: () => calls.push("stop"),
  };
  exports.scrollToY(12000);
  assert.equal(window.scrollY, 12000);
  assert.equal(exports.scroller.navigating, true, "entry autoplay stays suppressed until the scroll event settles");
  assert.deepEqual(calls, ["film:navigate", "pause scrub", ["settle", 0.65]]);
  for (const callback of frames.values()) callback();
  frames.clear();
  assert.equal(exports.scroller.navigating, false);
  assert.deepEqual(calls, ["film:navigate", "pause scrub", ["settle", 0.65], "resume"]);

  // A second skip cancels the first frame instead of releasing its entry guard early.
  exports.scrollToY(50000);
  assert.equal(window.scrollY, 19000, "clamp to the end of the page");
  exports.scrollToY(-1);
  assert.equal(window.scrollY, 0);
  assert.equal(frames.size, 1);
  assert.equal(exports.scroller.navigating, true);
  for (const callback of frames.values()) callback();
  assert.equal(exports.scroller.navigating, false);
});
