import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = ts.transpileModule(await readFile(new URL("../src/scroll-film/lib/useCountryPlayback.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;

function harness(reduced = false, autoplayEndTime, touch = false) {
  const window = Object.assign(new EventTarget(), { innerHeight: 1000, scrollY: 0 });
  const video = Object.assign(new EventTarget(), {
    readyState: 0, currentTime: 0, ended: false, paused: true, plays: 0, dataset: {},
    play() { this.plays++; this.paused = false; return Promise.resolve(); },
    pause() { this.paused = true; },
  });
  const ticks = new Set();
  const section = { getBoundingClientRect: () => ({ top: 1000 - window.scrollY }), querySelector: () => video };
  let stopped = false;
  let cleanup;
  const scroller = { navigating: false, lenis: {
    stop: () => { stopped = true; }, start: () => { stopped = false; },
    scrollTo: y => { window.scrollY = y; },
  } };
  const exports = {};
  vm.runInNewContext(source, {
    exports, window, AbortController, performance, Element: class Element {},
    document: { getElementById: id => id === "founder" ? section : null },
    require: name => name === "react" ? { useEffect: effect => { cleanup = effect(); } } : name.endsWith("/hooks") ? { useTouchDevice: () => touch } : {
      scroller, EV_NAVIGATE: "navigate", EV_PLAY_CHAPTER: "play",
      ScrollTrigger: { update() {} },
      gsap: {
        ticker: { add: tick => ticks.add(tick), remove: tick => ticks.delete(tick) },
        timeline: () => assert.fail("Selected video chapters should use native playback"),
      },
    },
  });
  exports.useCountryPlayback(reduced, [{ t: 0 }, { t: 8.5, end: 22 }], screen => 22 * (screen - 0.3) / 6,
    time => 0.3 + time / 22 * 6, 0.3, 6.3, 6.3, undefined, 6.3, "founder", 0, autoplayEndTime);
  return { window, video, tick: () => { for (const tick of ticks) tick(); }, cleanup: () => cleanup?.(), stopped: () => stopped,
    select: id => window.dispatchEvent(new CustomEvent("play", { detail: { id } })) };
}

test("selecting a video chapter waits for media, plays the full sequence and restores scrolling", () => {
  const app = harness();
  app.select("logistics");
  assert.equal(app.stopped(), false, "another chapter ignores the request");
  app.select("founder");
  assert.equal(app.stopped(), false, "media readiness must never lock scrolling");
  assert.equal(app.video.plays, 0, "do not skip the opening while the video loads");
  app.video.dispatchEvent(new Event("loadeddata"));
  assert.equal(app.video.paused, false);
  app.video.currentTime = 11;
  app.tick();
  assert.equal(app.window.scrollY, 4300, "the playhead and chapter text advance together");
  app.video.currentTime = 22;
  app.tick();
  assert.equal(app.video.paused, true);
  assert.equal(app.stopped(), false);
  app.cleanup();
});

test("a new navigation cancels pending media and running playback", () => {
  const app = harness();
  app.select("founder");
  app.window.dispatchEvent(new Event("navigate"));
  app.video.dispatchEvent(new Event("loadeddata"));
  assert.equal(app.video.plays, 0);
  assert.equal(app.stopped(), false);
  app.video.readyState = 2;
  app.select("founder");
  app.window.dispatchEvent(new Event("navigate"));
  assert.equal(app.video.paused, true);
  assert.equal(app.video.dataset.chapterPlayback, undefined);
  assert.equal(app.stopped(), false);
  app.cleanup();
});

test("ordinary scrolling is never swallowed and cancels explicit rail playback", () => {
  const app = harness(); app.select("founder");
  const wheel = new Event("wheel", { cancelable: true }); app.window.dispatchEvent(wheel);
  assert.equal(wheel.defaultPrevented, false);
  app.video.dispatchEvent(new Event("loadeddata"));
  assert.equal(app.video.plays, 0, "wheel cancels pending playback");
  app.video.readyState = 2; app.select("founder");
  const down = new Event("keydown", { cancelable: true });
  Object.defineProperty(down, "key", { value: "ArrowDown" }); app.window.dispatchEvent(down);
  assert.equal(down.defaultPrevented, false);
  assert.equal(app.video.paused, true); assert.equal(app.stopped(), false);
  app.cleanup();
});

test("reduced motion does not autoplay video chapters", () => {
  const app = harness(true);
  app.select("founder");
  assert.equal(app.video.plays, 0);
  assert.equal(app.stopped(), false);
  app.cleanup();
});

test("touch devices keep native scroll and never start chapter playback", () => {
  const app = harness(false, undefined, true);
  app.select("founder");
  const swipe = new Event("touchmove", { cancelable: true });
  Object.defineProperty(swipe, "touches", { value: [{ clientY: -100 }] });
  app.window.dispatchEvent(swipe);
  assert.equal(swipe.defaultPrevented, false);
  assert.equal(app.video.plays, 0);
  assert.equal(app.stopped(), false);
  app.cleanup();
});

test("pinch zoom and modified keyboard shortcuts do not start chapter playback", () => {
  const app = harness();
  app.window.scrollY = 2000;
  const pinch = new Event("touchmove", { cancelable: true });
  Object.defineProperty(pinch, "touches", { value: [{ clientY: -100 }, { clientY: 100 }] });
  app.window.dispatchEvent(pinch);
  assert.equal(pinch.defaultPrevented, false);
  for (const modifier of ["ctrlKey", "metaKey", "altKey"]) {
    const shortcut = new Event("keydown", { cancelable: true });
    Object.defineProperties(shortcut, { key: { value: "ArrowDown" }, [modifier]: { value: true } });
    app.window.dispatchEvent(shortcut);
    assert.equal(shortcut.defaultPrevented, false);
  }
  assert.equal(app.stopped(), false);
  assert.equal(app.video.plays, 0);
  app.cleanup();
});

test("a chapter can hold an exact pose before the clip ends", () => {
  const app = harness(false, 10);
  app.video.readyState = 2;
  app.select("founder");
  app.video.currentTime = 9.8;
  app.tick();
  assert.equal(app.video.paused, false, "continue through the earlier door-closing pose");
  app.video.currentTime = 10.1;
  app.tick();
  assert.equal(app.video.paused, true);
  assert.equal(app.video.currentTime, 10, "settle on the requested standing frame");
  assert.equal(app.window.scrollY, 1000 + (0.3 + 10 / 22 * 6) * 1000);
  assert.equal(app.stopped(), false, "the visitor can continue scrolling after the hold");
  app.cleanup();
});
