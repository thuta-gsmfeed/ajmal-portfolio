import assert from "node:assert/strict";
import { readFile, access, stat } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = ts.transpileModule(await readFile(new URL("../src/scroll-film/lib/media-loader.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const originals = {
  founder: ["/media/scrub/founder.mp4", "/media/scrub/founder.mp4"],
  "truck-v4": ["/media/scrub/truck.mp4", "/media/scrub/truck.mp4"],
  "yacht-company": ["/media/scrub/yachts.mp4", "/media/scrub/yachts.mp4"],
  "gsmfeed-intro": ["/media/gsmfeed-intro.mp4?quality=faststart-v2", "/media/gsmfeed%20intro.webm?quality=original-v1"],
};

test("narrow phones use cropped short-GOP footage with the existing focal positions", async () => {
  const exports = {};
  vm.runInNewContext(source, { exports, require: () => ({ getConnection: () => ({}), preferSmallVideo: () => false }), document: { createElement: () => ({ canPlayType: () => "probably" }) }, window: { matchMedia: () => ({ matches: true }) } });
  for (const [name, file] of Object.entries({ founder: "founder", "truck-v4": "truck", "yacht-company": "yachts" })) {
    const selected = exports.mobileScrubSource(name);
    assert.equal(selected, `/media/scrub/phone-v1/${file}.mp4`);
    await access(new URL(`../public${selected}`, import.meta.url));
  }
  assert.equal(exports.mobileScrubSource("journey"), "/media/scrub/phone-v1/journey.mp4");
});

for (const small of [false, true]) for (const h264 of [false, true]) {
  test(`delivery footage stays selected with small=${small}, h264=${h264}`, async () => {
    const exports = {};
    vm.runInNewContext(source, {
      exports,
      require: () => ({ getConnection: () => ({ downlink: 0.5, saveData: true }), preferSmallVideo: () => small }),
      window: { matchMedia: () => ({ matches: false }) },
      document: { createElement: () => ({ canPlayType: () => h264 ? "probably" : "" }) },
    });
    for (const [name, files] of Object.entries(originals)) {
      const selected = exports.videoSource(name);
      assert.equal(selected, files[h264 ? 0 : 1]);
      const pathname = decodeURIComponent(new URL(selected, "https://portfolio.test").pathname);
      await access(new URL(`../public${pathname}`, import.meta.url));
    }
  });
}

for (const mobile of [false, true]) {
  test(`journey selects the portrait delivery only on mobile=${mobile}`, async () => {
    const exports = {};
    vm.runInNewContext(source, {
      exports,
      require: () => ({ getConnection: () => ({}), preferSmallVideo: () => false }),
      window: { matchMedia: () => ({ matches: mobile }) },
      document: { createElement: () => ({ canPlayType: () => "probably" }) },
    });
    const selected = exports.videoSource("journey");
    assert.equal(selected, mobile ? "/media/scrub/phone-v1/journey.mp4" : "/media/journey.mp4");
    await access(new URL(`../public${new URL(selected, "https://portfolio.test").pathname}`, import.meta.url));
  });
}

for (const portrait of [true, false]) {
  test(`every film has a lite and a full tier for portrait=${portrait}`, async () => {
    const exports = {};
    vm.runInNewContext(source, { exports, require: () => ({}), window: { matchMedia: () => ({ matches: portrait }) } });
    for (const name of ["journey", "founder", "truck-v4", "yacht-company"]) {
      const tiers = exports.filmTiers(name);
      assert.equal(!!tiers.poster, portrait);
      const { size } = await stat(new URL(`../public${tiers.lite}`, import.meta.url));
      assert.ok(size < (portrait ? 1.5e6 : 3e6), `${tiers.lite} must stay small enough to download whole`);
      for (const file of [tiers.full, tiers.poster].filter(Boolean)) await access(new URL(`../public${file}`, import.meta.url));
    }
  });
}
