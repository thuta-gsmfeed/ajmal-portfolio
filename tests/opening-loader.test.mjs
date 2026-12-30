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

test("opening never waits for distant videos or a thirty-second bulk download", () => {
  assert.equal(exports.OPENING_MAX_MS, 8000);
  assert.equal(exports.openingStatus(true, true, true, 700).canExit, true);
});
