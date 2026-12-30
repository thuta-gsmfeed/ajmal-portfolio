import { spawnSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";

const sources = {
  "truck": "truck-original.mp4",
  founder: "founder.mp4",
  "journey-portrait": "journey-vertical-original.mp4",
  yachts: "yacht-company-m.mp4",
};
mkdirSync("public/media/scrub", { recursive: true });
for (const [name, file] of Object.entries(sources)) {
  if (process.argv[2] && name !== process.argv[2]) continue;
  const output = `public/media/scrub/${name}.mp4`;
  const result = spawnSync(process.env.FFMPEG || "ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-n", "-i", `public/media/${file}`,
    "-map", "0:v:0", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", "18",
    "-g", "6", "-keyint_min", "6", "-pix_fmt", "yuv420p", "-threads", "2",
    "-movflags", "+faststart", output,
  ], { stdio: "inherit" });
  if (result.status !== 0) throw new Error(`Encoding failed: ${name}`);
  console.log(`${name}: ${(statSync(output).size / 1e6).toFixed(2)} MB`);
}
