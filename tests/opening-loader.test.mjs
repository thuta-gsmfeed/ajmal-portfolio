import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const exports = {};
vm.runInNewContext(ts.transpileModule(await readFile(new URL("../src/scroll-film/lib/opening-loader.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, { exports });

test("opening waits for the first frame, logo and fonts, with a short minimum display", () => {
  const { openingStatus: status, OPENING_MIN_MS: min } = exports;
  assert.equal(status(true, true, false, 2000).canExit, false);
  assert.equal(status(false, true, true, 2000).canExit, false);
  assert.equal(status(true, false, true, 2000).canExit, false);
  assert.equal(status(true, true, true, min - 1).canExit, false);
  assert.equal(status(true, true, true, min).canExit, true);
  assert.equal(status(true, true, true, min).progress, 1);
});
test("failed or offline media cannot leave the opening stuck", () => {
  const { openingStatus: status, OPENING_MAX_MS: max } = exports;
  assert.equal(status(false, false, false, max - 1).canExit, false);
  const fallback = status(false, false, false, max);
  assert.equal(fallback.canExit, true);
  assert.equal(fallback.progress, 1);
  assert.equal(fallback.timedOut, true);
});

test("opening progress follows buffered footage without releasing an unready film", () => {
  const { openingStatus: status, videoBufferProgress } = exports;
  const video = { duration: 10, buffered: { length: 2, start: i => i ? 5 : 0, end: i => i ? 10 : 3 } };
  assert.equal(videoBufferProgress(video), 0.8);
  assert.equal(videoBufferProgress({ duration: NaN, buffered: video.buffered }), 0);
  assert.equal(status(true, true, false, 5000, 0.8).canExit, false);
  assert.ok(status(true, true, false, 5000, 0.8).progress < 1);
});
