import { spawnSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";

// Preserve 1080px height, source FPS, and the existing object-cover framing.
// Crops leave enough width for viewports with aspect ratio <= 2/3; Founder
// occupies 56svh and keeps its existing 80% horizontal focal position.
// CRF is set per film so each stays visually identical to its original while
// all four still arrive in time at 9 Mbps (see docs/mobile-scroll-performance.md).
const clips = {
  journey: { source: "journey-vertical-original.mp4", crop: "iw:ih:0:0", crf: "18" },
  founder: { source: "founder.mp4", crop: "1296:1080:trunc((iw-ow)*0.8/2)*2:0", crf: "21" },
  truck: { source: "truck-original.mp4", crop: "810:1080:(iw-ow)/2:0", crf: "19" },
  yachts: { source: "yacht-company-m.mp4", crop: "810:1080:(iw-ow)/2:0", crf: "18" },
};
const directory = "public/media/scrub/phone-v3";
mkdirSync(directory, { recursive: true });
mkdirSync("public/media/scrub/poster-v1", { recursive: true });
for (const [name, clip] of Object.entries(clips)) {
  if (process.argv[2] && name !== process.argv[2]) continue;
  const output = `${directory}/${name}.mp4`;
  const result = spawnSync(process.env.FFMPEG || "ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-n", "-i", `public/media/${clip.source}`,
    "-map", "0:v:0", "-an", "-vf", `crop=${clip.crop},setsar=1`,
    "-c:v", "libx264", "-preset", "veryslow", "-crf", clip.crf, "-pix_fmt", "yuv420p",
    "-g", "12", "-keyint_min", "12", "-sc_threshold", "0", "-bf", "2", "-refs", "3",
    "-threads", "2", "-movflags", "+faststart", output,
  ], { stdio: "inherit" });
  if (result.status !== 0) throw new Error(`Phone encoding failed: ${name}`);
  // The matching first frame, shown until the film itself has started.
  const poster = `public/media/scrub/poster-v1/${name}.webp`;
  spawnSync(process.env.FFMPEG || "ffmpeg", ["-loglevel", "error", "-n", "-i", `public/media/${clip.source}`,
    "-frames:v", "1", "-vf", `crop=${clip.crop},setsar=1`, "-quality", "92", poster], { stdio: "inherit" });
  console.log(`${name}: ${(statSync(output).size / 1e6).toFixed(2)} MB`);
}
