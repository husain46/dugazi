// Walk-up scene: layout, timeline maths and the canvas renderer (studio, floor, figures or real frames).
import { BOX, dissolveMask, drawFigure, shade, type FigureLook, type Pose } from "./figure";

// Timeline, in units (the GSAP timeline uses the same numbers as seconds).
export const WALK = 1;
export const POSE = 0.45;
export const SEG = WALK + POSE; // one look: walk up, then pose
export const EXIT = 0.4; // steps aside + dissolves while the next one starts walking
export const ASSEMBLE = 0.9; // all five settle into the line
export const HOLD = 0.7;
export const LINEUP_AT = 5 * SEG;
export const TOTAL = LINEUP_AT + ASSEMBLE + HOLD;

export type Layout = ReturnType<typeof layout>;
export type Rect = { x: number; y: number; w: number; h: number };

/** The real lineup photo (walkup/lineup.jpg): aspect + where each model stands, in 0..1 of the image. */
export const LINEUP = {
  aspect: 1672 / 941,
  centres: [0.2, 0.355, 0.505, 0.655, 0.81],
  gaps: [0.2763, 0.4306, 0.5766, 0.7285], // columns between neighbours (scripts/prep.py prints these)
  head: 0.07,
  feet: 0.91,
  top: 0.31, // hotspot on the shirt
  bottom: 0.64, // hotspot on the jogger
};

export function layout(w: number, h: number) {
  const mobile = w < 768;
  const lineH = mobile ? Math.min(h * 0.4, (w * 0.94) / 1.8) : h * 0.5;
  const spacing = mobile ? lineH * 0.36 : Math.min(lineH * 0.56, (w * 0.84 - lineH * 0.4) / 4);
  const lineFeet = h * (mobile ? 0.64 : 0.79);
  // lineup photo: as big as fits with room above the heads for the title; the five always fit the width
  const iw = Math.min(h * (mobile ? 0.5 : 0.74) * LINEUP.aspect, w * (mobile ? 1.26 : 1.22));
  const ih = iw / LINEUP.aspect;
  const bottom = mobile ? h * 0.6 + ih * 0.4 : Math.min(h * 0.97, h * 0.5 + ih * 0.62);
  const lr: Rect = { x: (w - iw) / 2, y: bottom - ih, w: iw, h: ih };
  return {
    lr,
    w,
    h,
    mobile,
    cx: w / 2,
    horizon: h * (mobile ? 0.47 : 0.52),
    feetNear: h * (mobile ? 0.75 : 0.95),
    hNear: h * (mobile ? 0.53 : 0.8),
    lineH,
    lineFeet,
    slots: [0, 1, 2, 3, 4].map((k) => w / 2 + (k - 2) * spacing),
  };
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return s - Math.floor(s);
};

// ---------- palette: burgundy studio → dark-to-light lineup studio ----------
type RGB = [number, number, number];
const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const mix = (a: string, b: string, t: number) => {
  const [x, y] = [hex(a), hex(b)];
  return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join(" ")})`;
};
const STUDIO = { top: "#22050b", wall: "#6d1026", floor: "#4e0d1b", near: "#1e0408" };
const LINE = { top: "#141211", wall: "#4b0a14", floor: "#4a1420", near: "#d6c4a4" };

export function lookAt(t: number) {
  return Math.min(4, Math.max(0, Math.floor(t / SEG)));
}

/** 0 → 1 while the five settle into the line. */
export const lineupAmt = (t: number) => clamp((t - LINEUP_AT) / ASSEMBLE);

type Item = {
  look: number;
  x: number;
  feet: number;
  h: number;
  z: number; // draw order, far first
  pose: Pose;
  dissolve: number;
  fog: number;
  reflect: number;
  frame?: number; // 0..1 through the real clip (full-bleed), when it exists
};

const STANCE = [0.7, -0.6, 0.4, -0.8, 0.55];
const START_X = [-0.07, 0.06, -0.04, 0.07, 0];

/** Where everyone is at time t. hasClip(i) → draw the real frames for look i. */
function items(t: number, L: Layout, hasClip: (i: number) => boolean): Item[] {
  const out: Item[] = [];
  const la = inOut(lineupAmt(t));
  const near = (i: number, x: number, z: number, walk: number, phase: number, extra: Partial<Item> = {}): Item => ({
    look: i,
    x,
    feet: L.horizon + (L.feetNear - L.horizon) / z,
    h: L.hNear / z,
    z,
    pose: { phase, walk, stance: STANCE[i] },
    dissolve: 0,
    fog: clamp((z - 1) / 8) * 0.6,
    reflect: 0.16,
    ...extra,
  });

  for (let i = 0; i < 5; i++) {
    const local = t - i * SEG;
    if (local < 0) break;
    const clip = hasClip(i);
    if (local <= SEG) {
      // walk up from the back, then pose
      const u = clamp(local / WALK);
      const e = 1 - Math.pow(1 - u, 1.7);
      const z = 1 + 8 * (1 - e);
      const x = lerp(L.cx + START_X[i] * L.w, L.cx, e);
      const it = near(i, x, z, 1 - smooth(0.8, 1, u), e * Math.PI * 9);
      if (clip) it.frame = clamp(local / SEG);
      if (i === 4 && la > 0) continue;
      out.push(it);
    } else if (i < 4 && local < SEG + EXIT) {
      // steps aside, dissolving into cotton
      const e = inOut((local - SEG) / EXIT);
      const side = i % 2 ? 1 : -1;
      const it = near(i, L.cx + side * e * L.w * (L.mobile ? 0.3 : 0.36), 1 + 0.3 * e, 0.35 * e, e * Math.PI * 2, {
        dissolve: smooth(0.05, 0.95, e),
        z: 0.5, // on top of the next one walking up
      });
      if (clip) it.frame = 1;
      out.push(it);
    }
  }

  if (la > 0) {
    for (let k = 0; k < 5; k++) {
      const pose = { phase: 0, walk: 0, stance: STANCE[k] };
      const base = { look: k, x: L.slots[k], feet: L.lineFeet, h: L.lineH, z: 1, pose, fog: 0, reflect: lerp(0.16, 0.34, la), dissolve: 0 };
      if (k === 4 && !hasClip(4)) {
        // model 5 steps back into the line
        out.push({ ...base, x: lerp(L.cx, L.slots[4], la), feet: lerp(L.feetNear, L.lineFeet, la), h: lerp(L.hNear, L.lineH, la) });
      } else {
        // the others materialise in place, left to right
        out.push({ ...base, dissolve: 1 - smooth(0.1 + k * 0.1, 0.5 + k * 0.1, la) });
      }
    }
    if (hasClip(4)) out.push({ look: 4, x: L.cx, feet: L.feetNear, h: L.hNear, z: 0.5, pose: { phase: 0, walk: 0, stance: 0 }, fog: 0, reflect: 0, dissolve: smooth(0, 0.6, la), frame: 1 });
  }
  return out.sort((a, b) => b.z - a.z);
}

export type Settle = { s: number; x: number; y: number };

export type Sources = {
  looks: FigureLook[];
  frame: (look: number, f: number) => HTMLImageElement | undefined; // nearest loaded frame
  poster: (look: number) => HTMLImageElement | undefined; // end still (fallback, low-end, model 1's final pose)
  settle: (look: number) => Settle | undefined; // clip ends early, crossfades into the poster from this transform
  window: number; // frames are this fraction of the full frame width (centre crop on mobile), else 1
  lineup: () => HTMLImageElement | undefined;
  matte: () => HTMLImageElement | undefined; // lineup people only (alpha)
};

/** Where a clip that settles ends (in 0..1 of the look's segment) and when the end still fades in. */
const CLIP_END = 0.74;
const FADE = [0.74, 0.86] as const; // the end still fades in from the clip's last used frame…
const SETTLE = [0.74, 0.98] as const; // …and keeps easing back to its own framing after (camera settles)

/** Canvas renderer. Call draw(t) on every timeline update and after resize. */
export function createRenderer(canvas: HTMLCanvasElement, src: Sources) {
  const ctx = canvas.getContext("2d")!;
  const fc = document.createElement("canvas"); // one figure at a time
  const fx = fc.getContext("2d")!;
  const rc = document.createElement("canvas"); // its reflection
  const rx = rc.getContext("2d")!;
  const kc = document.createElement("canvas"); // rim light
  const kx = kc.getContext("2d")!;
  const pc = document.createElement("canvas"); // lineup plate (photo + extended studio), rebuilt on resize
  const px = pc.getContext("2d")!;
  const oc = document.createElement("canvas"); // hover dim overlay
  const ox = oc.getContext("2d")!;
  let plate = false;
  let L = layout(1, 1);
  let dpr = 1;
  const focus = [0, 0, 0, 0, 0]; // 0..1 spotlight per lineup model (hover / tap)

  const grow = (c: HTMLCanvasElement, w: number, h: number) => {
    if (c.width < w) c.width = w;
    if (c.height < h) c.height = h;
  };

  function resize(w: number, h: number) {
    L = layout(w, h);
    dpr = Math.min(window.devicePixelRatio || 1, L.mobile ? 1.5 : 1.75);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    plate = false;
    return L;
  }

  /**
   * The lineup photo is 16:9 with little room above the heads. Build it once per size: the photo with feathered sides,
   * the studio extended around it from its own edge colours (black above, so the title fits), the glossy floor
   * stretched down below it.
   */
  function buildPlate(img: HTMLImageElement) {
    const W = canvas.width;
    const H = canvas.height;
    pc.width = W;
    pc.height = H;
    const r = { x: L.lr.x * dpr, y: L.lr.y * dpr, w: L.lr.w * dpr, h: L.lr.h * dpr };
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    // average colour of both side edges, 32 rows
    const sc = document.createElement("canvas");
    sc.width = 2;
    sc.height = 32;
    const sx = sc.getContext("2d", { willReadFrequently: true })!;
    sx.drawImage(img, 0, 0, iw * 0.03, ih, 0, 0, 1, 32);
    sx.drawImage(img, iw * 0.97, 0, iw * 0.03, ih, 1, 0, 1, 32);
    const d = sx.getImageData(0, 0, 2, 32).data;
    const row = (k: number) => `rgb(${[0, 1, 2].map((c) => Math.round((d[k * 8 + c] + d[k * 8 + 4 + c]) / 2)).join(" ")})`;
    px.fillStyle = row(0);
    px.fillRect(0, 0, W, r.y + 1);
    const g = px.createLinearGradient(0, r.y, 0, r.y + r.h);
    for (let k = 0; k < 32; k++) g.addColorStop(k / 31, row(k));
    px.fillStyle = g;
    px.fillRect(0, r.y, W, r.h);
    const below = Math.max(0, H - (r.y + r.h));
    px.fillStyle = row(31);
    px.fillRect(0, r.y + r.h - 1, W, below + 1);
    // photo + its floor stretched below, sides feathered into the extension
    const tc = document.createElement("canvas");
    tc.width = Math.ceil(r.w);
    tc.height = Math.ceil(r.h + below);
    const tx = tc.getContext("2d")!;
    tx.drawImage(img, 0, 0, r.w, r.h);
    if (below > 0) tx.drawImage(img, 0, ih * 0.975, iw, ih * 0.025, 0, r.h - 1, r.w, below + 1);
    tx.globalCompositeOperation = "destination-in";
    const f = tx.createLinearGradient(0, 0, r.w, 0);
    f.addColorStop(0, "rgb(0 0 0 / 0)");
    f.addColorStop(0.06, "rgb(0 0 0 / 1)");
    f.addColorStop(0.94, "rgb(0 0 0 / 1)");
    f.addColorStop(1, "rgb(0 0 0 / 0)");
    tx.fillStyle = f;
    tx.fillRect(0, 0, r.w, r.h + below);
    px.drawImage(tc, r.x, r.y);
    // soften the photo's top edge, darken the stretched floor towards the bottom
    const top = px.createLinearGradient(0, r.y, 0, r.y + r.h * 0.08);
    top.addColorStop(0, row(0));
    top.addColorStop(1, row(0).replace(")", " / 0)"));
    px.fillStyle = top;
    px.fillRect(0, r.y, W, r.h * 0.08);
    if (below > 0) {
      const fl = px.createLinearGradient(0, r.y + r.h, 0, H);
      fl.addColorStop(0, "rgb(18 3 6 / 0.15)");
      fl.addColorStop(1, "rgb(18 3 6 / 0.9)");
      px.fillStyle = fl;
      px.fillRect(0, r.y + r.h, W, below);
    }
    plate = true;
  }

  /** Others dim to 30%, the focused model keeps his light: a warm cone from above + a pool at his feet. */
  function spotlight(alpha: number) {
    const matte = src.matte();
    const amt = Math.max(...focus);
    if (!matte || amt <= 0.001) return;
    const W = canvas.width;
    const H = canvas.height;
    const r = { x: L.lr.x * dpr, y: L.lr.y * dpr, w: L.lr.w * dpr, h: L.lr.h * dpr };
    grow(oc, W, H);
    ox.setTransform(1, 0, 0, 1, 0, 0);
    ox.globalCompositeOperation = "source-over";
    ox.clearRect(0, 0, W, H);
    ox.fillStyle = "rgb(8 2 4 / 0.7)";
    ox.fillRect(0, 0, W, H);
    ox.globalCompositeOperation = "destination-out";
    const edges = [0, ...LINEUP.gaps, 1];
    focus.forEach((a, i) => {
      if (a <= 0.001) return;
      ox.save();
      ox.beginPath();
      ox.rect(r.x + edges[i] * r.w, 0, (edges[i + 1] - edges[i]) * r.w, H);
      ox.clip();
      ox.globalAlpha = a / amt;
      ox.drawImage(matte, r.x, r.y, r.w, r.h);
      ox.restore();
    });
    ctx.globalAlpha = amt * alpha;
    ctx.drawImage(oc, 0, 0, W, H, 0, 0, W, H);
    ctx.globalCompositeOperation = "screen";
    focus.forEach((a, i) => {
      if (a <= 0.001) return;
      const cx = r.x + LINEUP.centres[i] * r.w;
      const feet = r.y + LINEUP.feet * r.h;
      const bw = 0.11 * r.w;
      ctx.globalAlpha = a * alpha;
      const top = r.y;
      const cone = ctx.createLinearGradient(0, top, 0, feet);
      cone.addColorStop(0, "rgb(255 214 170 / 0)");
      cone.addColorStop(0.12, "rgb(255 214 170 / 0.2)");
      cone.addColorStop(1, "rgb(255 190 150 / 0.04)");
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(cx - bw * 0.25, top);
      ctx.lineTo(cx + bw * 0.25, top);
      ctx.lineTo(cx + bw, feet);
      ctx.lineTo(cx - bw, feet);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.translate(cx, feet);
      ctx.scale(1, 0.16);
      const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, bw * 1.3);
      pool.addColorStop(0, "rgb(255 205 170 / 0.35)");
      pool.addColorStop(1, "rgb(255 205 170 / 0)");
      ctx.fillStyle = pool;
      ctx.fillRect(-bw * 1.3, -bw * 1.3, bw * 2.6, bw * 2.6);
      ctx.restore();
    });
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
  }

  function background(la: number) {
    const { w, h, horizon, cx } = L;
    const W = w * dpr;
    const H = h * dpr;
    const hz = horizon * dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const wall = ctx.createLinearGradient(0, 0, 0, hz);
    wall.addColorStop(0, mix(STUDIO.top, LINE.top, la));
    wall.addColorStop(1, mix(STUDIO.wall, LINE.wall, la));
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, W, hz + 1);
    const floor = ctx.createLinearGradient(0, hz, 0, H);
    floor.addColorStop(0, mix(STUDIO.floor, LINE.floor, la));
    floor.addColorStop(1, mix(STUDIO.near, LINE.near, la));
    ctx.fillStyle = floor;
    ctx.fillRect(0, hz, W, H - hz);
    // cyclorama: melt the horizon
    const band = ctx.createLinearGradient(0, hz - 0.1 * H, 0, hz + 0.08 * H);
    band.addColorStop(0, "rgb(0 0 0 / 0)");
    band.addColorStop(0.55, mix(STUDIO.wall, LINE.floor, la).replace(")", " / 0.55)"));
    band.addColorStop(1, "rgb(0 0 0 / 0)");
    ctx.fillStyle = band;
    ctx.fillRect(0, hz - 0.1 * H, W, 0.18 * H);
    // one warm spotlight from above
    const spot = ctx.createRadialGradient(cx * dpr, -0.15 * H, 0, cx * dpr, -0.15 * H, 1.05 * H);
    spot.addColorStop(0, `rgb(255 214 176 / ${lerp(0.22, 0.12, la)})`);
    spot.addColorStop(0.55, `rgb(255 190 150 / ${lerp(0.07, 0.04, la)})`);
    spot.addColorStop(1, "rgb(255 190 150 / 0)");
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, H);
  }

  function floorFx(it: Item) {
    const x = it.x * dpr;
    const y = it.feet * dpr;
    const r = it.h * dpr;
    const a = 1 - it.dissolve;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.12);
    const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.55);
    pool.addColorStop(0, `rgb(255 205 170 / ${0.2 * a})`);
    pool.addColorStop(1, "rgb(255 205 170 / 0)");
    ctx.fillStyle = pool;
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.2);
    shadow.addColorStop(0, `rgb(12 2 5 / ${0.55 * a})`);
    shadow.addColorStop(1, "rgb(12 2 5 / 0)");
    ctx.fillStyle = shadow;
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
    ctx.restore();
  }

  function figure(it: Item, fog: string) {
    const hp = it.h * dpr;
    const cw = Math.ceil(BOX.w * hp);
    const ch = Math.ceil(BOX.h * hp);
    grow(fc, cw + 2, ch + 2);
    fx.setTransform(1, 0, 0, 1, 0, 0);
    fx.clearRect(0, 0, cw + 2, ch + 2);
    fx.setTransform(hp, 0, 0, hp, BOX.left * hp, BOX.top * hp);
    drawFigure(fx, src.looks[it.look], it.pose, hp);
    shade(fx, fog, it.fog);
    fx.setTransform(1, 0, 0, 1, 0, 0);
    // warm rim from the spotlight behind: the figure minus itself shifted down-left = a thin top-right edge
    const o = Math.max(1, 0.0035 * hp);
    grow(kc, cw + 2, ch + 2);
    kx.globalCompositeOperation = "copy";
    kx.drawImage(fc, 0, 0, cw, ch, 0, 0, cw, ch);
    kx.globalCompositeOperation = "destination-out";
    kx.drawImage(fc, 0, 0, cw, ch, -o, o * 0.8, cw, ch);
    kx.globalCompositeOperation = "source-in";
    kx.fillStyle = `rgb(255 216 176 / ${0.42 * (1 - it.fog)})`;
    kx.fillRect(0, 0, cw, ch);
    fx.drawImage(kc, 0, 0, cw, ch, 0, 0, cw, ch);
    if (it.dissolve > 0) {
      fx.globalCompositeOperation = "destination-in";
      fx.drawImage(dissolveMask(it.dissolve), 0, 0, cw, ch);
      fx.globalCompositeOperation = "source-over";
    }
    const dx = it.x * dpr - BOX.left * hp;
    const feet = it.feet * dpr;

    if (it.reflect > 0) {
      // mirrored in the floor, fading away from the feet
      grow(rc, cw + 2, ch + 2);
      rx.setTransform(1, 0, 0, 1, 0, 0);
      rx.clearRect(0, 0, cw + 2, ch + 2);
      rx.setTransform(1, 0, 0, -1, 0, ch);
      rx.drawImage(fc, 0, 0, cw, ch, 0, 0, cw, ch);
      rx.setTransform(1, 0, 0, 1, 0, 0);
      const top = ch - BOX.top * hp;
      const g = rx.createLinearGradient(0, top, 0, top + 0.5 * hp);
      g.addColorStop(0, "rgb(0 0 0 / 1)");
      g.addColorStop(1, "rgb(0 0 0 / 0)");
      rx.globalCompositeOperation = "destination-in";
      rx.fillStyle = g;
      rx.fillRect(0, 0, cw, ch);
      rx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = it.reflect;
      ctx.drawImage(rc, 0, 0, cw, ch, dx, feet - top, cw, ch);
      ctx.globalAlpha = 1;
    }
    const blur = it.z > 2.5 ? Math.min(2.5, (it.z - 2.5) * 0.5) * dpr : 0;
    if (blur) ctx.filter = `blur(${blur.toFixed(1)}px)`;
    ctx.drawImage(fc, 0, 0, cw, ch, dx, feet - BOX.top * hp, cw, ch);
    if (blur) ctx.filter = "none";

    if (it.dissolve > 0 && it.dissolve < 1) {
      // loose cotton fibres drifting up
      const a = it.dissolve;
      ctx.fillStyle = "#FFF3D6";
      for (let j = 0; j < 36; j++) {
        const s = it.look * 41 + j;
        const px = it.x + (rand(s) - 0.5) * 0.34 * it.h + (rand(s + 3) - 0.5) * a * 0.25 * it.h;
        const py = it.feet - (0.1 + rand(s + 1) * 0.85) * it.h - a * (0.1 + rand(s + 2) * 0.35) * it.h;
        ctx.globalAlpha = Math.sin(Math.PI * a) * (0.35 + rand(s + 4) * 0.6);
        ctx.beginPath();
        ctx.arc(px * dpr, py * dpr, (0.6 + rand(s + 5) * 1.6) * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  /**
   * Draw one clip image (a frame or the poster) into the full-frame rect `r`. Images are the centre `src.window` of
   * the frame (mobile) or all of it. k = how far into the settle transform (1 = at the last used frame, 0 = natural).
   */
  function plot(c: CanvasRenderingContext2D, img: HTMLImageElement, r: Rect, st?: Settle, k = 0) {
    const s = st ? lerp(1, st.s, k) : 1;
    const mx = st ? st.x * k : 0;
    const my = st ? st.y * k : 0;
    const win = src.window;
    c.drawImage(img, r.x + (((1 - win) / 2) * s + mx) * r.w, r.y + my * r.h, win * s * r.w, s * r.h);
  }

  /** Stretch the image's top and bottom rows over whatever the rect leaves uncovered (spot beam up, floor down). */
  function bleed(c: CanvasRenderingContext2D, img: HTMLImageElement, r: Rect) {
    const { naturalWidth: iw, naturalHeight: ih } = img;
    const x = r.x + ((1 - src.window) / 2) * r.w;
    const w = src.window * r.w;
    const b = r.y + r.h;
    if (r.y > 0) c.drawImage(img, 0, 0, iw, 2, x, 0, w, r.y + 1);
    if (b < canvas.height) c.drawImage(img, 0, ih - 2, iw, 2, x, b - 1, w, canvas.height - b + 1);
  }

  /** Real clip frame, full-bleed (cover), slid aside + dissolved on exit. Poster until frames load (and on low-end). */
  function clipFrame(it: Item) {
    const st = src.settle(it.look);
    const f = it.frame!;
    const poster = src.poster(it.look);
    const img = src.frame(it.look, st ? clamp(f / CLIP_END) : f);
    const base = img ?? poster;
    if (!base) return figure({ ...it, frame: undefined }, mix(STUDIO.wall, LINE.wall, 0));
    const W = canvas.width;
    const H = canvas.height;
    // cover the screen with the image we have, then grow that to the full frame (mobile images are a centre window).
    // Mobile: 78% of the height, under the HUD, so his head clears the header; the studio bleeds above and below.
    const s = Math.max(W / base.naturalWidth, (L.mobile ? H * 0.78 : H) / base.naturalHeight);
    const fw = (base.naturalWidth * s) / src.window;
    const fh = base.naturalHeight * s;
    const r = { x: (W - fw) / 2 + (it.x - L.cx) * dpr, y: L.mobile ? H * 0.13 : (H - fh) / 2, w: fw, h: fh };
    const c = it.dissolve ? fx : ctx;
    if (it.dissolve) {
      grow(fc, W, H);
      fx.setTransform(1, 0, 0, 1, 0, 0);
      fx.clearRect(0, 0, W, H);
    }
    if (L.mobile) bleed(c, base, r);
    if (img) plot(c, img, r);
    else {
      // no frames (yet / low-end): the end still, with a slow push-in so it isn't dead
      const z = lerp(1.08, 1, inOut(clamp(f)));
      plot(c, base, { x: r.x - ((z - 1) * r.w) / 2, y: r.y - ((z - 1) * r.h) / 2, w: r.w * z, h: r.h * z });
    }
    const fade = st && img && poster ? smooth(FADE[0], FADE[1], f) : 0;
    if (fade > 0) {
      // model 1: the clip stops before Veo overshoots; the end pose fades in, easing from his last framing to its own
      c.globalAlpha = fade;
      plot(c, poster!, r, st, 1 - inOut(smooth(SETTLE[0], SETTLE[1], f)));
      c.globalAlpha = 1;
    }
    if (!it.dissolve) return;
    fx.globalCompositeOperation = "destination-in";
    fx.drawImage(dissolveMask(it.dissolve), 0, 0, W, H);
    fx.globalCompositeOperation = "source-over";
    ctx.drawImage(fc, 0, 0, W, H, 0, 0, W, H);
  }

  function draw(t: number, hasClip: (i: number) => boolean) {
    const la = inOut(lineupAmt(t));
    background(la);
    const list = items(t, L, hasClip);
    const fog = mix(STUDIO.wall, LINE.wall, la);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (const it of list) if (it.frame === undefined) floorFx(it);
    for (const it of list) {
      if (it.dissolve >= 1) continue;
      if (it.frame !== undefined) clipFrame(it);
      else figure(it, fog);
    }
    // real lineup still, when it exists, takes over the drawn line
    const img = src.lineup();
    if (img && la > 0) {
      if (!plate) buildPlate(img);
      const a = smooth(0.25, 0.9, la);
      ctx.globalAlpha = a;
      ctx.drawImage(pc, 0, 0);
      ctx.globalAlpha = 1;
      spotlight(a);
    }
  }

  /** Spotlight amount per lineup model (0..1). */
  const setFocus = (i: number, a: number) => void (focus[i] = a);

  return { resize, draw, setFocus };
}
