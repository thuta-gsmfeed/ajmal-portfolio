import { spawn } from "node:child_process";
import { access, mkdir, stat } from "node:fs/promises";

/**
 * Two delivery tiers for scroll-scrubbed films on phones and slow connections.
 *  - scrub/lite-v1: about 1 MB each. A stand-in until the full film arrives.
 *  - scrub/phone-v1: full-quality portrait films at the original 1080px height
 *    and frame rate, which replace the stand-in as soon as they have downloaded.
 * No B-frames and few reference frames keep each seek cheap to decode.
 * Directories are served as immutable: use a new version when replacing files.
 *
 * Usage: node scripts/generate-phone-videos.mjs [name filter]
 */
const media = "public/media";
const films = {
  // Portrait crops keep the existing object-cover framing. Founder occupies
  // 56svh and keeps its 80% horizontal focal position.
  journey: { portrait: ["journey-vertical-original.mp4", null], wide: "journey.mp4" },
  founder: { portrait: ["founder.mp4", "crop=1296:1080:trunc((iw-ow)*0.8/2)*2:0"], wide: "founder.mp4" },
  truck: { portrait: ["truck-original.mp4", "crop=810:1080:(iw-ow)/2:0"], wide: "truck-original.mp4" },
  yachts: { portrait: ["yacht-company-m.mp4", "crop=810:1080:(iw-ow)/2:0"], wide: "yacht-company-m.mp4" },
};
const lite = { crf: 30, gop: 12, refs: 2 };
const full = { crf: 22, gop: 6, refs: 1 };
const jobs = Object.entries(films).flatMap(([name, { portrait: [source, crop], wide }]) => [
  { source, filters: [crop, "scale=-2:576"], output: `scrub/lite-v1/${name}-portrait.mp4`, ...lite, poster: true },
  { source: wide, filters: ["scale=-2:540"], output: `scrub/lite-v1/${name}-wide.mp4`, ...lite },
  { source, filters: [crop], output: `scrub/phone-v1/${name}.mp4`, ...full, ...(name === "journey" && { crf: 18 }) },
]).filter(job => !process.argv[2] || job.output.includes(process.argv[2]));

const ffmpeg = args => new Promise((resolve, reject) => {
  spawn(process.env.FFMPEG || "ffmpeg", ["-hide_banner", "-loglevel", "error", "-n", ...args], { stdio: "inherit" })
    .on("error", reject)
    .on("exit", code => code === 0 ? resolve() : reject(new Error(`Encoding failed: ${args.at(-1)}`)));
});
const exists = file => access(file).then(() => true, () => false);

async function run(job) {
  const input = `${media}/${job.source}`, output = `${media}/${job.output}`;
  const filters = [...job.filters.filter(Boolean), "setsar=1"].join(",");
  if (!await exists(output)) await ffmpeg([
    "-i", input, "-map", "0:v:0", "-an", "-vf", filters,
    "-c:v", "libx264", "-preset", "slow", "-crf", String(job.crf), "-pix_fmt", "yuv420p",
    "-g", String(job.gop), "-keyint_min", String(job.gop), "-sc_threshold", "0", "-bf", "0", "-refs", String(job.refs),
    "-threads", "1", "-movflags", "+faststart", output,
  ]);
  const poster = output.replace(".mp4", ".webp");
  if (job.poster && !await exists(poster)) await ffmpeg([
    "-i", input, "-frames:v", "1", "-vf", [job.filters[0], "scale=-2:1080", "setsar=1"].filter(Boolean).join(","), "-quality", "70", poster,
  ]);
  console.log(`${job.output}: ${((await stat(output)).size / 1e6).toFixed(2)} MB`);
}

for (const directory of ["lite-v1", "phone-v1"]) await mkdir(`${media}/scrub/${directory}`, { recursive: true });
const queue = [...jobs];
await Promise.all(Array.from({ length: 3 }, async () => { for (let job; (job = queue.shift());) await run(job); }));
