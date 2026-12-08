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

export function layout(w: number, h: number) {
  const mobile = w < 768;
  const lineH = mobile ? Math.min(h * 0.4, (w * 0.94) / 1.8) : h * 0.5;
  const spacing = mobile ? lineH * 0.36 : Math.min(lineH * 0.56, (w * 0.84 - lineH * 0.4) / 4);
  const lineFeet = h * (mobile ? 0.64 : 0.79);
  return {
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

export type Sources = {
  looks: FigureLook[];
  frame: (look: number, f: number) => HTMLImageElement | undefined; // nearest loaded frame
  lineup: () => HTMLImageElement | undefined;
};

/** Canvas renderer. Call draw(t) on every timeline update and after resize. */
export function createRenderer(canvas: HTMLCanvasElement, src: Sources) {
  const ctx = canvas.getContext("2d")!;
  const fc = document.createElement("canvas"); // one figure at a time
  const fx = fc.getContext("2d")!;
  const rc = document.createElement("canvas"); // its reflection
  const rx = rc.getContext("2d")!;
  const kc = document.createElement("canvas"); // rim light
  const kx = kc.getContext("2d")!;
  let L = layout(1, 1);
  let dpr = 1;

  const grow = (c: HTMLCanvasElement, w: number, h: number) => {
    if (c.width < w) c.width = w;
    if (c.height < h) c.height = h;
  };

  function resize(w: number, h: number) {
    L = layout(w, h);
    dpr = Math.min(window.devicePixelRatio || 1, L.mobile ? 1.5 : 1.75);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    return L;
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

  /** Real clip frame, full-bleed (cover), slid aside + dissolved on exit. */
  function clipFrame(it: Item) {
    const img = src.frame(it.look, it.frame!);
    if (!img) return figure({ ...it, frame: undefined }, mix(STUDIO.wall, LINE.wall, 0));
    const W = canvas.width;
    const H = canvas.height;
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const iw = img.naturalWidth * s;
    const ih = img.naturalHeight * s;
    const dx = (W - iw) / 2 + (it.x - L.cx) * dpr;
    if (!it.dissolve) return ctx.drawImage(img, dx, (H - ih) / 2, iw, ih);
    grow(fc, W, H);
    fx.setTransform(1, 0, 0, 1, 0, 0);
    fx.clearRect(0, 0, W, H);
    fx.drawImage(img, dx, (H - ih) / 2, iw, ih);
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
      const W = canvas.width;
      const H = canvas.height;
      const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      ctx.globalAlpha = smooth(0.25, 0.9, la);
      ctx.drawImage(img, (W - img.naturalWidth * s) / 2, (H - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s);
      ctx.globalAlpha = 1;
    }
  }

  return { resize, draw };
}
