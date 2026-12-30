import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";

// Run with FFMPEG=/path/to/ffmpeg node scripts/generate-mobile-sequences.mjs [name].
// Silent frames only; retain the original files for desktop playback.
const sources = {
  "truck-v4": "truck-original.mp4",
  journey: "journey-vertical-original.mp4",
  founder: "founder.mp4",
  "yacht-company": "yacht-company-m.mp4",
};
for (const [name, source] of Object.entries(sources)) {
  if (process.argv[2] && name !== process.argv[2]) continue;
  const fps = name === "journey" ? 10 : 15;
  const directory = path.resolve("public/media/sequences", name);
  mkdirSync(directory, { recursive: true });
  // Fail rather than silently leave stale frames when regenerating.
  if (readdirSync(directory).length) throw new Error(`Use an empty output directory: ${directory}`);
  const result = spawnSync(process.env.FFMPEG || "ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-i", `public/media/${source}`,
    "-an", "-vf", `fps=${fps},scale=720:-2`, "-c:v", "libwebp", "-quality", "45",
    "-compression_level", "4", "-start_number", "0", `${directory}/%04d.webp`,
  ], { stdio: "inherit" });
  if (result.status !== 0) throw new Error(`FFmpeg failed for ${name}`);
  const frames = readdirSync(directory).filter(file => file.endsWith(".webp")).sort();
  const bytes = frames.reduce((sum, file) => sum + statSync(path.join(directory, file)).size, 0);
  if (bytes > 5 * 1024 * 1024) throw new Error(`${name} exceeds 5 MiB; reduce quality or fps before shipping`);
  const buffers = frames.map(file => readFileSync(path.join(directory, file)));
  const offsets = [0];
  buffers.forEach(buffer => offsets.push(offsets[offsets.length - 1] + buffer.length));
  // One transfer avoids hundreds of HTTP requests. Each slice is an independent WebP.
  writeFileSync(path.join(directory, "frames.bin"), Buffer.concat(buffers));
  writeFileSync(path.join(directory, "manifest.json"), JSON.stringify({ fps, count: frames.length, width: 720, bytes, offsets }) + "\n");
  frames.forEach(file => unlinkSync(path.join(directory, file)));
  console.log(`${name}: ${frames.length} frames, ${(bytes / 1024 / 1024).toFixed(2)} MiB`);
}
