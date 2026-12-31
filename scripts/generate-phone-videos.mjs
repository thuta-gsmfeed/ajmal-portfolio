import { spawnSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";

// Preserve 1080px height, source FPS, and the existing object-cover framing.
// Crops leave enough width for viewports with aspect ratio <= 2/3; Founder
// occupies 56svh and keeps its existing 80% horizontal focal position.
const clips = {
  founder: { source: "founder.mp4", crop: "1296:1080:trunc((iw-ow)*0.8/2)*2:0" },
  truck: { source: "truck-original.mp4", crop: "810:1080:(iw-ow)/2:0" },
  yachts: { source: "yacht-company-m.mp4", crop: "810:1080:(iw-ow)/2:0" },
};
const directory = "public/media/scrub/phone-v1";
mkdirSync(directory, { recursive: true });
for (const [name, clip] of Object.entries(clips)) {
  if (process.argv[2] && name !== process.argv[2]) continue;
  const output = `${directory}/${name}.mp4`;
  const result = spawnSync(process.env.FFMPEG || "ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-n", "-i", `public/media/${clip.source}`,
    "-map", "0:v:0", "-an", "-vf", `crop=${clip.crop},setsar=1`,
    "-c:v", "libx264", "-preset", "slow", "-crf", "22", "-pix_fmt", "yuv420p",
    "-g", "6", "-keyint_min", "6", "-sc_threshold", "0", "-bf", "0", "-refs", "1",
    "-threads", "2", "-movflags", "+faststart", output,
  ], { stdio: "inherit" });
  if (result.status !== 0) throw new Error(`Phone encoding failed: ${name}`);
  console.log(`${name}: ${(statSync(output).size / 1e6).toFixed(2)} MB`);
}
