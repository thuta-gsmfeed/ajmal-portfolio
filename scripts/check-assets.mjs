import { readdir, stat } from "node:fs/promises";
import path from "node:path";

const limit = 25 * 1024 * 1024;
async function oversized(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const results = await Promise.all(entries.map(async entry => {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) return oversized(file);
    const { size } = await stat(file);
    return size > limit ? [`${file}: ${(size / 1024 / 1024).toFixed(1)} MiB`] : [];
  }));
  return results.flat();
}

const files = await oversized("public");
if (files.length) {
  console.error(`Cloudflare assets must be at most 25 MiB. Replace or move these files before deploying:\n${files.join("\n")}`);
  process.exitCode = 1;
} else {
  console.log("All public assets are within Cloudflare's 25 MiB limit.");
}
