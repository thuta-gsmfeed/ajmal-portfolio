import assert from "node:assert/strict";
import test from "node:test";
import { demoTime, followPlayhead, captionPose } from "../src/scroll-film/lib/projectmix/scroll-progress.mjs";

test("demo movement follows scroll distance in either direction and holds at rest", () => {
  const part = [3.55, 6.2];
  const start = demoTime(part, 500, 1000, 500);
  const middle = demoTime(part, 0, 1000, 500);
  const end = demoTime(part, -500, 1000, 500);
  assert.equal(start, part[0]);
  assert.equal(end, part[1]);
  assert.equal(middle, (part[0] + part[1]) / 2);
  assert.ok(demoTime(part, 100, 1000, 500) < middle, "upward scroll rewinds");
  let time = start;
  for (let i = 0; i < 120; i++) time = followPlayhead(time, middle, 1 / 60);
  assert.equal(time, middle);
  assert.equal(followPlayhead(time, middle, 1), middle, "idle time does not autoplay");
});

test("captions slide up into the center, hold there and exit upward", () => {
  const entering = captionPose(450, 2250, 0, 900);
  const centered = captionPose(0, 1800, 0, 900);
  const exiting = captionPose(-1300, 500, 0, 900);
  assert.ok(entering.y > 0 && entering.opacity < 1);
  assert.deepEqual(centered, { opacity: 1, y: 0 });
  assert.ok(exiting.y < 0 && exiting.opacity < 1);
  assert.deepEqual(captionPose(500, 2188, 500, 844), { opacity: 1, y: 0 }, "mobile uses the reading area below its demo");
});

test("faster scrolling advances further without jumping beyond the active part", () => {
  const part = [0, 3.55];
  assert.ok(demoTime(part, 100, 1000, 500) > demoTime(part, 400, 1000, 500));
  assert.equal(demoTime(part, 2000, 1000, 500), part[0]);
  assert.equal(demoTime(part, -2000, 1000, 500), part[1]);
  const slowFrames = followPlayhead(0, 3, 1 / 30);
  const fastFrames = followPlayhead(followPlayhead(0, 3, 1 / 60), 3, 1 / 60);
  assert.ok(Math.abs(slowFrames - fastFrames) < 1e-10);
});
