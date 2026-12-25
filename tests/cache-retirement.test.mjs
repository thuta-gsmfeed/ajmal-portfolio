import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

test("retirement releases only the old film caches and does not intercept requests", async () => {
  const source = await readFile(new URL("../public/media-cache-sw.js", import.meta.url), "utf8");
  const handlers = {};
  const deleted = [];
  const calls = [];
  vm.runInNewContext(source, {
    caches: {
      keys: async () => ["gholzad-film-v1-video", "gholzad-film-v1-assets", "another-app"],
      delete: async name => { deleted.push(name); },
    },
    self: {
      addEventListener: (name, fn) => { handlers[name] = fn; },
      skipWaiting: async () => { calls.push("skip waiting"); },
      clients: { claim: async () => { calls.push("claim"); } },
      registration: { unregister: async () => { calls.push("unregister"); } },
    },
  });
  await new Promise(resolve => handlers.install({ waitUntil: promise => promise.then(resolve) }));
  await new Promise(resolve => handlers.activate({ waitUntil: promise => promise.then(resolve) }));
  assert.deepEqual(deleted, ["gholzad-film-v1-video", "gholzad-film-v1-assets"]);
  assert.deepEqual(calls, ["skip waiting", "claim", "unregister"]);
  assert.equal(handlers.fetch, undefined);
});

test("new visitors register no worker; existing unrelated workers are left alone", async () => {
  const source = ts.transpileModule(await readFile(new URL("../src/scroll-film/lib/media-loader.ts", import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  let updates = 0;
  let registrations = [];
  const exports = {};
  vm.runInNewContext(source, {
    exports, URL, require: () => ({}),
    navigator: { serviceWorker: {
      getRegistrations: async () => registrations,
      register: () => assert.fail("Do not install a cache for new visitors"),
    } },
  });
  await exports.retireLegacyMediaCache();
  registrations = [
    { active: { scriptURL: "https://site.test/unrelated.js" }, update: () => assert.fail("Unrelated worker") },
    { active: { scriptURL: "https://site.test/media-cache-sw.js" }, update: async () => { updates++; } },
  ];
  await exports.retireLegacyMediaCache();
  assert.equal(updates, 1);
});
