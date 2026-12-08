// Walk-up frames: public/assets/walkup/model-N.mp4 → webp frame sequences for the scroll-scrubbed canvas.
//   desktop: walkup/model-N/frame_001.webp … (1280px wide)
//   mobile:  walkup/model-N/m/frame_001.webp … (720px wide, every 2nd frame)
// Also lineup.jpg → lineup-m.webp (mobile). Writes walkup/frames.json, which the home page reads at build.
// Runs before every build (prebuild). Skips clips whose frames are newer than the mp4.
// Missing clips are fine: the scene draws its placeholder figure for that look.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ffmpeg from "ffmpeg-static";

const DIR = join(process.cwd(), "public/assets/walkup");
const FRAMES = 72; // desktop frames per clip (mobile gets half)
const run = (args) => execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...args]);
const newer = (a, b) => existsSync(a) && statSync(a).mtimeMs > statSync(b).mtimeMs;
const count = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".webp")).length : 0);

function duration(file) {
  // ffmpeg prints "Duration: 00:00:05.04" on stderr when given no output
  try {
    execFileSync(ffmpeg, ["-hide_banner", "-i", file], { stdio: "pipe" });
  } catch (e) {
    const m = String(e.stderr).match(/Duration: (\d+):(\d+):([\d.]+)/);
    if (m) return +m[1] * 3600 + +m[2] * 60 + +m[3];
  }
  return 5;
}

function extract(clip, out, n, width, quality) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const fps = (n / duration(clip)).toFixed(4);
  run(["-i", clip, "-vf", `fps=${fps},scale=${width}:-2:flags=lanczos`, "-frames:v", String(n), "-c:v", "libwebp", "-quality", String(quality), join(out, "frame_%03d.webp")]);
}

if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
const manifest = { clips: {}, lineup: null };

for (let n = 1; n <= 5; n++) {
  const clip = join(DIR, `model-${n}.mp4`);
  const out = join(DIR, `model-${n}`);
  if (!existsSync(clip)) {
    console.log(`walkup: model-${n}.mp4 missing → placeholder figure`);
    continue;
  }
  if (!(newer(join(out, "frame_001.webp"), clip) && count(out) > 0 && count(join(out, "m")) > 0)) {
    console.log(`walkup: extracting model-${n}.mp4`);
    extract(clip, out, FRAMES, 1280, 78);
    extract(clip, join(out, "m"), FRAMES / 2, 720, 72);
  }
  manifest.clips[n] = { desktop: count(out), mobile: count(join(out, "m")) };
}

const lineup = join(DIR, "lineup.jpg");
if (existsSync(lineup)) {
  const m = join(DIR, "lineup-m.webp");
  if (!newer(m, lineup)) run(["-i", lineup, "-vf", "scale=900:-2:flags=lanczos", "-c:v", "libwebp", "-quality", "80", m]);
  manifest.lineup = { desktop: "/assets/walkup/lineup.jpg", mobile: "/assets/walkup/lineup-m.webp" };
} else console.log("walkup: lineup.jpg missing → drawn lineup");

writeFileSync(join(DIR, "frames.json"), JSON.stringify(manifest, null, 2) + "\n");
