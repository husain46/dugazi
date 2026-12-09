// Walk-up frames: public/assets/walkup/model-N.mp4 → webp frame sequences for the scroll-scrubbed canvas.
//   desktop: walkup/model-N/frame_001.webp … (1216×684: the clip minus a 5% border that holds the Veo watermark)
//   mobile:  walkup/model-N/m/frame_001.webp … (MOBILE_FRAMES, a centre window MOBILE_WINDOW wide, so he stays large)
//   All webp q90 + a light unsharp (the clips are 720p; the scene never upscales them more than ~1.2×).
//   poster:  walkup/model-N-end.jpg → model-N/poster.webp (+ m/poster.webp), same crop. Fallback + low-end phones.
// Also lineup.jpg → lineup-m.webp (mobile). Writes walkup/frames.json, which the home page reads at build.
// Runs before every build (prebuild). Skips clips whose source files haven't changed (size stamp in frames.json).
// Missing clips are fine: the scene draws its placeholder figure for that look.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import ffmpeg from "ffmpeg-static";

const DIR = join(process.cwd(), "public/assets/walkup");
const FRAMES = 72; // desktop frames per clip
const MOBILE_FRAMES = 30; // fewer + smaller on phones
const QUALITY = 90;
const SHARPEN = "unsharp=5:5:0.55:5:5:0"; // light luma sharpen after scaling/cropping
const VERSION = 3; // bump to force re-extraction
const MOBILE_WINDOW = 0.44; // mobile frames keep the centre 44% of the width
const CROP = "crop=trunc(iw*0.95/2)*2:trunc(ih*0.95/2)*2:trunc(iw*0.025):0"; // drops the bottom-right watermark
const WINDOW = `crop=trunc(iw*${MOBILE_WINDOW}/2)*2:ih`;
// Per clip: use only the first `until` seconds, then the scene crossfades into the end still,
// which starts at `settle` (scale + offset, in frame widths/heights) so it lines up with the last used frame.
const CLIPS = { 1: { until: 3.6, settle: { s: 1.23, x: -0.1188, y: -0.0193 } } };

const run = (args) => execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", ...args]);
const count = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => f.startsWith("frame_")).length : 0);
const size = (f) => (existsSync(f) ? statSync(f).size : 0);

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

function extract(clip, out, n, until, filters, quality) {
  mkdirSync(out, { recursive: true });
  const fps = (n / (until ?? duration(clip))).toFixed(4);
  const trim = until ? ["-t", String(until)] : [];
  run([...trim, "-i", clip, "-vf", [`fps=${fps}`, ...filters].join(","), "-frames:v", String(n), "-c:v", "libwebp", "-quality", String(quality), join(out, "frame_%03d.webp")]);
}

const still = (src, out, filters, quality) =>
  run(["-i", src, "-vf", ["scale=1280:720:flags=lanczos", ...filters, SHARPEN].join(","), "-c:v", "libwebp", "-quality", String(quality), out]);

if (!existsSync(DIR)) mkdirSync(DIR, { recursive: true });
let old = { clips: {} };
try {
  old = JSON.parse(readFileSync(join(DIR, "frames.json"), "utf8"));
} catch {}
const manifest = { mobileWindow: MOBILE_WINDOW, clips: {}, lineup: null };

for (let n = 1; n <= 5; n++) {
  const clip = join(DIR, `model-${n}.mp4`);
  const end = join(DIR, `model-${n}-end.jpg`);
  const out = join(DIR, `model-${n}`);
  if (!existsSync(clip)) {
    console.log(`walkup: model-${n}.mp4 missing → placeholder figure`);
    continue;
  }
  const cfg = CLIPS[n] ?? {};
  const stamp = `${VERSION}:${size(clip)}:${size(end)}:${cfg.until ?? ""}`;
  const poster = existsSync(end);
  if (old.clips?.[n]?.stamp !== stamp || count(out) !== FRAMES || count(join(out, "m")) !== MOBILE_FRAMES) {
    console.log(`walkup: extracting model-${n}.mp4`);
    rmSync(out, { recursive: true, force: true });
    extract(clip, out, FRAMES, cfg.until, [CROP, SHARPEN], QUALITY);
    extract(clip, join(out, "m"), MOBILE_FRAMES, cfg.until, [CROP, WINDOW, SHARPEN], QUALITY);
    if (poster) {
      still(end, join(out, "poster.webp"), [CROP], QUALITY);
      still(end, join(out, "m/poster.webp"), [CROP, WINDOW], QUALITY);
    }
  }
  manifest.clips[n] = { desktop: count(out), mobile: count(join(out, "m")), poster, ...(cfg.settle && { settle: cfg.settle }), stamp };
}

const lineup = join(DIR, "lineup.jpg");
if (existsSync(lineup)) {
  const m = join(DIR, "lineup-m.webp");
  const stamp = `${VERSION}:${size(lineup)}`;
  if (old.lineup?.stamp !== stamp || !existsSync(m)) run(["-i", lineup, "-vf", "scale=1000:-2:flags=lanczos", "-c:v", "libwebp", "-quality", "82", m]);
  const matte = existsSync(join(DIR, "lineup-matte.webp")) ? "/assets/walkup/lineup-matte.webp" : null;
  manifest.lineup = { desktop: "/assets/walkup/lineup.jpg", mobile: "/assets/walkup/lineup-m.webp", matte, stamp };
} else console.log("walkup: lineup.jpg missing → drawn lineup");

writeFileSync(join(DIR, "frames.json"), JSON.stringify(manifest, null, 2) + "\n");
