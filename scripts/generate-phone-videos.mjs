import { spawnSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";

// Preserve 1080px height and source FPS. Phones play the vertical masters whole;
// portrait tablets see exactly the centered 810x1080 part of Truck and Yachts.
// CRF is set per film so each stays visually identical to its original while
// all four still arrive in time at 9 Mbps (see docs/mobile-scroll-performance.md).
const whole = "iw:ih:0:0", centered = "810:1080:(iw-ow)/2:0";
const clips = {
  journey: { source: "journey-vertical-original.mp4", crop: whole, crf: "18", video: "phone-v3/journey", still: "poster-v1/journey" },
  founder: { source: "mobile-originals/founder.mp4", crop: whole, crf: "20", video: "phone-v4/founder", still: "poster-v2/founder" },
  truck: { source: "mobile-originals/truck.mp4", crop: whole, crf: "20", video: "phone-v4/truck", still: "poster-v2/truck" },
  "truck-tablet": { source: "truck-original.mp4", crop: centered, crf: "19", video: "phone-v3/truck", still: "poster-v1/truck" },
  yachts: { source: "yacht-company-m.mp4", crop: centered, crf: "18", video: "phone-v3/yachts", still: "poster-v1/yachts" },
};
for (const directory of ["phone-v3", "phone-v4", "poster-v1", "poster-v2"]) mkdirSync(`public/media/scrub/${directory}`, { recursive: true });
for (const [name, clip] of Object.entries(clips)) {
  if (process.argv[2] && name !== process.argv[2]) continue;
  const output = `public/media/scrub/${clip.video}.mp4`;
  const result = spawnSync(process.env.FFMPEG || "ffmpeg", [
    "-hide_banner", "-loglevel", "error", "-n", "-i", `public/media/${clip.source}`,
    "-map", "0:v:0", "-an", "-vf", `crop=${clip.crop},setsar=1`,
    "-c:v", "libx264", "-preset", "veryslow", "-crf", clip.crf, "-pix_fmt", "yuv420p",
    "-g", "12", "-keyint_min", "12", "-sc_threshold", "0", "-bf", "2", "-refs", "3",
    "-threads", "2", "-movflags", "+faststart", output,
  ], { stdio: "inherit" });
  if (result.status !== 0) throw new Error(`Phone encoding failed: ${name}`);
  // The matching first frame, shown until the film itself has started.
  const poster = `public/media/scrub/${clip.still}.webp`;
  spawnSync(process.env.FFMPEG || "ffmpeg", ["-loglevel", "error", "-n", "-i", `public/media/${clip.source}`,
    "-frames:v", "1", "-vf", `crop=${clip.crop},setsar=1`, "-quality", "92", poster], { stdio: "inherit" });
  console.log(`${name}: ${(statSync(output).size / 1e6).toFixed(2)} MB`);
}
