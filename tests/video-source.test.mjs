import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = ts.transpileModule(await readFile(new URL("../src/scroll-film/lib/media-loader.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const originals = {
  founder: ["/media/founder.mp4?version=ajmal-20261225", "/media/founder.mp4?version=ajmal-20261225"],
  "truck-v4": ["/media/truck-v4-m.mp4?quality=4k-faststart-v2", "/media/truck-v4.webm?quality=original-v1"],
  "yacht-company": ["/media/yacht-company-m.mp4?quality=faststart-v2", "/media/yacht-company.webm?quality=original-v1"],
  "gsmfeed-intro": ["/media/gsmfeed-intro.mp4?quality=faststart-v2", "/media/gsmfeed%20intro.webm?quality=original-v1"],
};

for (const small of [false, true]) for (const h264 of [false, true]) {
  test(`original footage stays selected with small=${small}, h264=${h264}`, async () => {
    const exports = {};
    vm.runInNewContext(source, {
      exports,
      require: () => ({ getConnection: () => ({ downlink: 0.5, saveData: true }), preferSmallVideo: () => small }),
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
