import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = ts.transpileModule(await readFile(new URL("../src/scroll-film/lib/video-scrubber.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
function harness(fps = 24) {
  const exports = {}, seeks = [];
  let current = 0;
  const video = {
    readyState: 4, seeking: false, duration: 20, dataset: {},
    get currentTime() { return current; },
    set currentTime(value) { current = value; seeks.push(value); this.seeking = true; },
  };
  vm.runInNewContext(source, { exports });
  return { video, seeks, scrub: exports.createVideoScrubber(video, fps), decoded: () => { video.seeking = false; } };
}
test("one decoder seek is in flight and completion catches up to the latest scroll target", () => {
  const app = harness();
  app.scrub(2, 0); app.scrub(5, 50); app.scrub(8, 100);
  assert.deepEqual(app.seeks, [2]);
  app.decoded(); app.scrub(8, 150);
  assert.deepEqual(app.seeks, [2, 8], "skip stale intermediate targets and extra easing seeks");
  app.decoded(); app.scrub(3, 200);
  assert.deepEqual(app.seeks, [2, 8, 3], "reverse scrolling seeks directly too");
});
test("high refresh rate input is bounded and subframe changes do not seek", () => {
  const app = harness(30);
  for (let i = 0; i < 120; i++) {
    app.decoded(); app.scrub(1 + i / 30, i * 1000 / 120);
  }
  assert.equal(app.seeks.length, 30, "120 Hz input produces at most 30 seeks/s");
  app.decoded(); app.scrub(5, 1100); app.decoded();
  const count = app.seeks.length;
  for (let i = 1; i < 10; i++) app.scrub(5 + i / 1000, 1100 + i * 40);
  assert.equal(app.seeks.length, count, "do not decode the same source frame again");
});
test("unready media and explicit chapter playback keep ownership of the decoder", () => {
  const app = harness();
  app.video.readyState = 0; app.scrub(2, 0);
  app.video.readyState = 4; app.video.dataset.chapterPlayback = "auto"; app.scrub(2, 50);
  delete app.video.dataset.chapterPlayback;
  app.video.duration = NaN; app.scrub(2, 100);
  app.video.duration = Infinity; app.scrub(2, 150);
  app.video.duration = 20; app.scrub(NaN, 200);
  assert.deepEqual(app.seeks, []);
  app.scrub(2, 250); assert.deepEqual(app.seeks, [2]);
});
test("targets stay on source frames and never seek beyond the last decodable frame", () => {
  const app = harness();
  app.scrub(1.01, 0); assert.equal(app.video.currentTime, 1);
  app.decoded(); app.scrub(50, 100);
  assert.equal(app.video.currentTime, 20 - 1 / 24);
  app.decoded(); app.scrub(-1, 200); assert.equal(app.video.currentTime, 0);
});
test("a seek that never completes does not block later scrolling", () => {
  const app = harness();
  app.scrub(2, 0); app.scrub(5, 1000);
  assert.deepEqual(app.seeks, [2]);
  app.scrub(5, 1600);
  assert.deepEqual(app.seeks, [2, 5]);
});

test("a moving scroll stays inside the downloaded part; a resting one goes to its frame", () => {
  const exports = {}, ranges = [[0, 6]];
  vm.runInNewContext(source, { exports });
  const video = { currentTime: 3, buffered: { get length() { return ranges.length; }, start: i => ranges[i][0], end: i => ranges[i][1] } };
  const limit = exports.withinBuffer(video, 24);
  assert.equal(limit(5, 0), 5);
  assert.equal(limit(9, 100), 6 - 2 / 24, "show the newest downloaded frame instead of freezing");
  ranges[0][1] = 8;
  assert.equal(limit(10, 200), 8 - 2 / 24, "follow the download");
  assert.equal(limit(10, 600), 10, "fetch the exact frame once the scroll rests");
  assert.equal(limit(2, 700), 2, "reverse inside the downloaded part");
  ranges.length = 0;
  assert.equal(limit(12, 800), 3, "nothing downloaded yet: stay put while moving");
});

function stallHarness() {
  const exports = {}, listeners = {}, state = { end: 0 };
  vm.runInNewContext(source, { exports });
  const video = { duration: 13, networkState: 2, error: null, buffered: { length: 1, start: () => 0, end: () => state.end },
    addEventListener: (type, run) => { listeners[type] = run; }, removeEventListener: () => {} };
  return { video, state, listeners, watch: exports.createStallWatch(video) };
}
test("a film is loaded again only when its frame is missing and nothing arrives", () => {
  const { state, listeners, watch } = stallHarness();
  for (let t = 0; t < 20000; t += 1000) { state.end += 0.1; assert.equal(watch.stalled(false, t), false, "slow is not stalled"); }
  assert.equal(watch.stalled(false, 21500), false);
  assert.equal(watch.stalled(false, 22100), true);
  assert.equal(watch.stalled(false, 26000), false, "wait longer before each further attempt");
  assert.equal(watch.stalled(false, 28200), true);
  listeners.seeked(); assert.equal(watch.stalled(false, 60000), false, "a finished seek is progress");
  for (let t = 60000; t < 90000; t += 1000) assert.equal(watch.stalled(true, t), false, "the wanted frame is showing");
});
test("back from the background, an unfinished silent download is noticed within two seconds", () => {
  const { video, state, listeners, watch } = stallHarness();
  state.end = 6; watch.stalled(true, 0); watch.hurry();
  assert.equal(watch.stalled(true, 90000), false);
  state.end = 7; assert.equal(watch.stalled(true, 91500), false, "leftover data may still drain in");
  listeners.seeked(); assert.equal(watch.stalled(true, 93600), true, "even though frames already here still show");
  const whole = stallHarness(); whole.state.end = 13; whole.watch.stalled(true, 0); whole.watch.hurry();
  for (let t = 90000; t < 99000; t += 500) assert.equal(whole.watch.stalled(true, t), false, "a complete film is left alone");
  video.error = {}; watch.rest(); assert.equal(watch.stalled(false, 100000), false);
  assert.equal(watch.stalled(false, 102000), true, "a broken film is replaced soon");
});
