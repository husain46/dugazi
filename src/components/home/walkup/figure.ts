// Placeholder walk-up figure, drawn on canvas: a faceless cream figure (studio mannequin feel) dressed in
// the look's real colours. Replaced per look by the real frame sequence when walkup/model-N.mp4 exists.
// Units: figure height = 1, origin = floor between the feet, y up is negative.

export type Top = { kind: "polo" | "tee" | "oversized"; colour: string; collar?: string; stripes?: [string, string] };
export type Bottom = { kind: "jogger" | "pants"; colour: string; panel?: string; melange?: boolean };
export type FigureLook = { top: Top; bottom: Bottom };

/** Walk state. walk = 0 → standing pose, 1 → full stride. stance varies the standing pose per model. */
export type Pose = { phase: number; walk: number; stance: number };

const SKIN = "#F6E7C8"; // cream, a touch deeper than the page cream so lit edges can glow
const SEAM = "rgb(40 6 14 / 0.16)";
export const BOX = { left: 0.22, top: 1.02, w: 0.44, h: 1.05 }; // figure bounds in units

type Pt = [number, number, number?]; // x, y, corner radius

/** Closed polygon with rounded corners (per-point radius, default r). */
function poly(pts: Pt[], r = 0.006) {
  const p = new Path2D();
  const n = pts.length;
  const mid = (a: Pt, b: Pt) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(pts[n - 1], pts[0]);
  p.moveTo(start[0], start[1]);
  for (let i = 0; i < n; i++) {
    const c = pts[i];
    const m = mid(c, pts[(i + 1) % n]);
    p.arcTo(c[0], c[1], m[0], m[1], c[2] ?? r);
  }
  p.closePath();
  return p;
}

const mirror = (pts: Pt[]): Pt[] => pts.map(([x, y, r]) => [-x, y, r] as Pt).reverse();
const flipX = (pts: Pt[], s: number): Pt[] => pts.map(([x, y, r]) => [x * s, y, r] as Pt);

// ---------- body ----------
function headPath() {
  const p = new Path2D();
  p.moveTo(0, -1);
  p.bezierCurveTo(0.032, -1, 0.047, -0.976, 0.046, -0.94);
  p.bezierCurveTo(0.045, -0.906, 0.032, -0.878, 0, -0.872);
  p.bezierCurveTo(-0.032, -0.878, -0.045, -0.906, -0.046, -0.94);
  p.bezierCurveTo(-0.047, -0.976, -0.032, -1, 0, -1);
  return p;
}

function neckPath() {
  const p = new Path2D();
  p.moveTo(-0.021, -0.905);
  p.lineTo(-0.024, -0.855);
  p.bezierCurveTo(-0.04, -0.835, -0.09, -0.83, -0.112, -0.814);
  p.lineTo(-0.112, -0.78);
  p.lineTo(0.112, -0.78);
  p.lineTo(0.112, -0.814);
  p.bezierCurveTo(0.09, -0.83, 0.04, -0.835, 0.024, -0.855);
  p.lineTo(0.021, -0.905);
  p.closePath();
  return p;
}

function armPath(s: number) {
  // outer contour shoulder → hand tip, then inner contour back up
  const pts: Pt[] = [
    [0.108, -0.822, 0.02], [0.146, -0.79, 0.03], [0.153, -0.7, 0.04], [0.149, -0.6], [0.145, -0.52, 0.03],
    [0.138, -0.462], [0.142, -0.43, 0.01], [0.136, -0.396, 0.012], [0.126, -0.384, 0.01], [0.117, -0.402, 0.01],
    [0.12, -0.46], [0.124, -0.53, 0.03], [0.127, -0.6], [0.116, -0.71, 0.02],
  ];
  return poly(flipX(pts, s));
}

function drawArm(ctx: CanvasRenderingContext2D, s: number, swing: number, out: number) {
  // pendulum about the shoulder; forward swing foreshortens the arm a little
  ctx.save();
  ctx.translate(s * (0.132 + out), -0.79);
  ctx.rotate(-s * swing * 0.06);
  ctx.scale(1, 1 - 0.05 * Math.abs(swing));
  ctx.translate(-s * 0.132, 0.79);
  ctx.fillStyle = SKIN;
  ctx.fill(armPath(s));
  ctx.restore();
}

// ---------- garments ----------
function torsoPath(kind: Top["kind"]) {
  const big = kind === "oversized";
  const left: Pt[] = big
    ? [[-0.138, -0.808, 0.03], [-0.186, -0.652, 0.006], [-0.14, -0.634, 0.006], [-0.128, -0.7, 0.01], [-0.131, -0.5], [-0.128, -0.454, 0.006]]
    : [[-0.116, -0.814, 0.026], [-0.164, -0.704, 0.005], [-0.126, -0.686, 0.005], [-0.108, -0.738, 0.01], [-0.1, -0.63, 0.06], [-0.107, -0.515], [-0.104, -0.486, 0.006]];
  const hem: Pt = [0, big ? -0.448 : -0.48, 0.2];
  const neck: Pt[] = kind === "polo" ? [[0.034, -0.848, 0.01], [0, -0.816, 0.004], [-0.034, -0.848, 0.01]] : [[0.038, -0.848, 0.01], [0, -0.818, 0.04], [-0.038, -0.848, 0.01]];
  return poly([...left, hem, ...mirror(left), ...neck], 0.008);
}

function legPath(s: number, fy: number, kind: Bottom["kind"]) {
  const k = fy * 0.45; // knee follows the foot a little
  const pts: Pt[] =
    kind === "jogger"
      ? [[0, -0.536], [0.103, -0.536, 0.02], [0.108, -0.42, 0.08], [0.095, -0.27 + k, 0.08], [0.088, -0.12 + fy, 0.03], [0.079, -0.07 + fy, 0.01], [0.076, -0.04 + fy, 0.006], [0.038, -0.04 + fy, 0.006], [0.033, -0.07 + fy, 0.01], [0.024, -0.26 + k, 0.08], [0.006, -0.428, 0.01], [0, -0.428]]
      : [[0, -0.536], [0.103, -0.536, 0.02], [0.109, -0.42, 0.08], [0.101, -0.26 + k, 0.1], [0.097, -0.026 + fy, 0.004], [0.02, -0.026 + fy, 0.004], [0.019, -0.25 + k, 0.1], [0.006, -0.428, 0.01], [0, -0.428]];
  return poly(flipX(pts, s), 0.006);
}

// shared jersey texture (created once, client only)
let knit: CanvasPattern | null = null;
function knitPattern(ctx: CanvasRenderingContext2D, px: number, strong: boolean): CanvasPattern {
  if (!knit) {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    const img = g.createImageData(64, 64);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() > 0.5 ? 255 : 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 20 + Math.random() * 50;
    }
    g.putImageData(img, 0, 0);
    knit = ctx.createPattern(c, "repeat")!;
  }
  knit.setTransform(new DOMMatrix().scale((strong ? 0.9 : 0.7) / px));
  return knit;
}

function drawShoe(ctx: CanvasRenderingContext2D, s: number, fy: number, scale: number) {
  const x = s * 0.057;
  const w = 0.04 * scale;
  ctx.fillStyle = "#efe2c6";
  ctx.beginPath();
  ctx.moveTo(x - w, fy + 0.002);
  ctx.lineTo(x - w, -0.022 + fy);
  ctx.bezierCurveTo(x - w, -0.044 + fy, x + w, -0.044 + fy, x + w, -0.022 + fy);
  ctx.lineTo(x + w, fy + 0.002);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fffaf0"; // sole
  ctx.fillRect(x - w, fy - 0.006, w * 2, 0.008);
}

function drawLeg(ctx: CanvasRenderingContext2D, b: Bottom, s: number, fy: number, scale: number, px: number) {
  drawShoe(ctx, s, fy, scale);
  if (b.kind === "jogger") {
    ctx.fillStyle = SKIN; // ankle
    ctx.fillRect(s * 0.057 - 0.015, -0.052 + fy, 0.03, 0.024);
  }
  const leg = legPath(s, fy, b.kind);
  ctx.fillStyle = b.colour;
  ctx.fill(leg);
  ctx.save();
  ctx.clip(leg);
  ctx.fillStyle = knitPattern(ctx, px, !!b.melange);
  ctx.globalAlpha = b.melange ? 0.7 : 0.2;
  ctx.fillRect(-0.2, -0.6, 0.4, 0.62);
  ctx.globalAlpha = 1;
  if (b.panel) {
    // tonal side panel down the outer seam
    ctx.fillStyle = b.panel;
    ctx.beginPath();
    ctx.moveTo(s * 0.114, -0.54);
    ctx.lineTo(s * 0.084, -0.54);
    ctx.lineTo(s * 0.072, fy);
    ctx.lineTo(s * 0.11, fy);
    ctx.fill();
  }
  if (b.kind === "jogger") {
    ctx.fillStyle = "rgb(0 0 0 / 0.18)"; // ribbed cuff
    ctx.fillRect(-0.2, -0.074 + fy, 0.4, 0.036);
    ctx.fillStyle = "rgb(0 0 0 / 0.08)"; // gathered fabric above the cuff
    ctx.fillRect(-0.2, -0.1 + fy, 0.4, 0.022);
  }
  // knee + shin crease, soft
  const crease = ctx.createLinearGradient(s * 0.045, 0, s * 0.075, 0);
  crease.addColorStop(0, "rgb(0 0 0 / 0)");
  crease.addColorStop(0.5, "rgb(0 0 0 / 0.12)");
  crease.addColorStop(1, "rgb(0 0 0 / 0)");
  ctx.fillStyle = crease;
  ctx.fillRect(-0.2, -0.42, 0.4, 0.38 + fy);
  // waistband
  ctx.fillStyle = "rgb(0 0 0 / 0.14)";
  ctx.fillRect(-0.2, -0.536, 0.4, 0.016);
  ctx.restore();
  ctx.strokeStyle = SEAM;
  ctx.lineWidth = 0.0025;
  ctx.stroke(leg);
}

function drawTop(ctx: CanvasRenderingContext2D, t: Top, px: number) {
  const torso = torsoPath(t.kind);
  ctx.fillStyle = t.colour;
  ctx.fill(torso);
  ctx.save();
  ctx.clip(torso);
  if (t.stripes) {
    // bands curve gently round the body
    const band = 0.05;
    for (let y = -0.88, i = 0; y < -0.4; y += band, i++) {
      ctx.fillStyle = t.stripes[i % 2];
      ctx.beginPath();
      ctx.moveTo(-0.2, y);
      ctx.quadraticCurveTo(0, y + 0.012, 0.2, y);
      ctx.lineTo(0.2, y + band + 0.001);
      ctx.quadraticCurveTo(0, y + band + 0.013, -0.2, y + band + 0.001);
      ctx.fill();
    }
  }
  ctx.fillStyle = knitPattern(ctx, px, false);
  ctx.globalAlpha = 0.2;
  ctx.fillRect(-0.2, -0.9, 0.4, 0.5);
  ctx.globalAlpha = 1;
  // drape: soft fold shadows from the chest down, darker under the arms
  for (const [x, w, a] of [[-0.07, 0.03, 0.07], [0.055, 0.026, 0.06]] as const) {
    const g = ctx.createRadialGradient(x, -0.5, 0, x, -0.5, 0.22);
    g.addColorStop(0, `rgb(0 0 0 / ${a})`);
    g.addColorStop(1, "rgb(0 0 0 / 0)");
    ctx.save();
    ctx.scale(w / 0.11, 1);
    ctx.fillStyle = g;
    ctx.fillRect(-0.4, -0.75, 0.8, 0.3);
    ctx.restore();
  }
  // hem band
  ctx.fillStyle = "rgb(0 0 0 / 0.1)";
  ctx.fillRect(-0.2, t.kind === "oversized" ? -0.472 : -0.502, 0.4, 0.03);
  ctx.restore();
  ctx.strokeStyle = SEAM;
  ctx.lineWidth = 0.0025;
  ctx.stroke(torso);

  if (t.kind === "polo") {
    ctx.fillStyle = "rgb(0 0 0 / 0.1)"; // placket
    ctx.fillRect(-0.009, -0.812, 0.018, 0.08);
    ctx.fillStyle = t.collar ?? t.colour;
    for (const s of [-1, 1]) {
      const flap = poly(flipX([[0.003, -0.806, 0.002], [0.036, -0.852, 0.006], [0.058, -0.836, 0.006], [0.038, -0.794, 0.004]], s));
      ctx.fill(flap);
      ctx.save();
      ctx.clip(flap);
      ctx.fillStyle = "rgb(0 0 0 / 0.12)";
      ctx.fillRect(s > 0 ? 0.03 : -0.07, -0.86, 0.04, 0.07);
      ctx.restore();
      ctx.strokeStyle = SEAM;
      ctx.stroke(flap);
    }
    ctx.fillStyle = "rgb(255 250 240 / 0.55)";
    for (const y of [-0.785, -0.757]) {
      ctx.beginPath();
      ctx.arc(0, y, 0.004, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // ribbed crew neck
    ctx.strokeStyle = "rgb(0 0 0 / 0.18)";
    ctx.lineWidth = 0.009;
    ctx.beginPath();
    ctx.moveTo(-0.036, -0.845);
    ctx.quadraticCurveTo(0, -0.808, 0.036, -0.845);
    ctx.stroke();
  }
}

/** Draws the figure into ctx (already transformed to units). px = device pixels per unit (for textures). */
export function drawFigure(ctx: CanvasRenderingContext2D, look: FigureLook, pose: Pose, px: number) {
  const { phase, walk, stance } = pose;
  const L = Math.sin(phase) * walk; // >0: left leg forward
  const C = Math.cos(phase) * walk;
  const lift = (v: number) => -0.028 * Math.max(0, v); // swing leg lifts mid-stride
  const stand = (1 - walk) * stance; // standing pose: weight on one leg
  const fyL = 0.014 * L + lift(C) + 0.008 * Math.max(0, stand);
  const fyR = -0.014 * L + lift(-C) + 0.008 * Math.max(0, -stand);
  const bob = -0.008 * Math.abs(C);
  const sway = 0.006 * L + 0.008 * stand;

  ctx.save();
  ctx.translate(sway, bob);
  const legs: [number, number, number][] = [
    [-1, fyL, 1 + 0.05 * L],
    [1, fyR, 1 - 0.05 * L],
  ];
  legs.sort((a, b) => a[1] - b[1]).forEach(([s, fy, sc]) => drawLeg(ctx, look.bottom, s, fy - bob, sc, px)); // back leg first
  ctx.fillStyle = SKIN;
  ctx.fill(neckPath());
  const out = look.top.kind === "oversized" ? 0.024 : 0; // arms clear the boxy body
  drawArm(ctx, -1, -L, out);
  drawArm(ctx, 1, L, out);
  drawTop(ctx, look.top, px);
  ctx.save();
  ctx.rotate(0.02 * stand); // head follows the weight shift
  ctx.fillStyle = SKIN;
  ctx.fill(headPath());
  ctx.restore();
  ctx.restore();
}

/** Light pass over the drawn figure: key light from upper left, cylinder falloff, floor darkening, distance fog. */
export function shade(ctx: CanvasRenderingContext2D, fog: string, fogAmt: number) {
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  const v = ctx.createLinearGradient(0, -1, 0, 0);
  v.addColorStop(0, "rgb(255 236 214 / 0.1)");
  v.addColorStop(0.5, "rgb(60 8 18 / 0.08)");
  v.addColorStop(1, "rgb(30 4 10 / 0.46)");
  ctx.fillStyle = v;
  ctx.fillRect(-BOX.left, -BOX.top, BOX.w, BOX.h);
  const h = ctx.createLinearGradient(-0.19, 0, 0.19, 0);
  h.addColorStop(0, "rgb(30 4 10 / 0.3)");
  h.addColorStop(0.28, "rgb(255 232 208 / 0.1)");
  h.addColorStop(0.45, "rgb(255 232 208 / 0.04)");
  h.addColorStop(0.7, "rgb(30 4 10 / 0.16)");
  h.addColorStop(1, "rgb(30 4 10 / 0.55)");
  ctx.fillStyle = h;
  ctx.fillRect(-BOX.left, -BOX.top, BOX.w, BOX.h);
  if (fogAmt > 0) {
    ctx.globalAlpha = fogAmt;
    ctx.fillStyle = fog;
    ctx.fillRect(-BOX.left, -BOX.top, BOX.w, BOX.h);
  }
  ctx.restore();
}

// ---------- dissolve ----------
// Smooth value noise thresholded into soft masks (precomputed levels, so it costs one drawImage per frame).
const LEVELS = 24;
let noise: Float32Array | null = null;
const masks: (HTMLCanvasElement | undefined)[] = [];
const NW = 160;
const NH = 320;

/** Smooth value noise on a gw × gh grid, sampled at (x, y) in 0..1. */
function octave(gw: number, gh: number) {
  const grid = Float32Array.from({ length: gw * gh }, () => Math.random());
  return (u: number, v: number) => {
    const fx = u * (gw - 1);
    const fy = v * (gh - 1);
    const x0 = Math.min(gw - 2, Math.floor(fx));
    const y0 = Math.min(gh - 2, Math.floor(fy));
    const sx = (fx - x0) ** 2 * (3 - 2 * (fx - x0));
    const sy = (fy - y0) ** 2 * (3 - 2 * (fy - y0));
    const a = grid[y0 * gw + x0] * (1 - sx) + grid[y0 * gw + x0 + 1] * sx;
    const b = grid[(y0 + 1) * gw + x0] * (1 - sx) + grid[(y0 + 1) * gw + x0 + 1] * sx;
    return a * (1 - sy) + b * sy;
  };
}

function noiseField() {
  if (noise) return noise;
  const big = octave(9, 17);
  const mid = octave(25, 49);
  const fine = octave(70, 140);
  noise = new Float32Array(NW * NH);
  for (let y = 0; y < NH; y++)
    for (let x = 0; x < NW; x++) {
      const u = x / NW;
      const v = y / NH;
      // blobs + fibres, biased so the head goes first (rises like cotton)
      noise[y * NW + x] = big(u, v) * 0.5 + mid(u, v) * 0.26 + fine(u, v) * 0.12 + v * 0.12;
    }
  return noise;
}

/** Mask canvas for dissolve amount a (0 = solid, 1 = gone). */
export function dissolveMask(a: number) {
  const level = Math.min(LEVELS - 1, Math.max(0, Math.round(a * (LEVELS - 1))));
  if (masks[level]) return masks[level]!;
  const n = noiseField();
  const c = document.createElement("canvas");
  c.width = NW;
  c.height = NH;
  const g = c.getContext("2d")!;
  const img = g.createImageData(NW, NH);
  const t = (level / (LEVELS - 1)) * 1.06 - 0.03;
  for (let i = 0; i < n.length; i++) img.data[i * 4 + 3] = Math.min(1, Math.max(0, (n[i] - t) / 0.025)) * 255;
  g.putImageData(img, 0, 0);
  masks[level] = c;
  return c;
}

// How each placeholder figure is dressed (colours sampled from the real product photos / lineup).
export const FIGS: FigureLook[] = [
  { top: { kind: "polo", colour: "#4f9e6a", stripes: ["#4f9e6a", "#3d6cc4"], collar: "#efe4c9" }, bottom: { kind: "jogger", colour: "#1a191b" } },
  { top: { kind: "oversized", colour: "#d9c7a6" }, bottom: { kind: "jogger", colour: "#d6ad80", panel: "#c49a6c" } },
  { top: { kind: "polo", colour: "#c9dcd3" }, bottom: { kind: "jogger", colour: "#1a191b" } },
  { top: { kind: "polo", colour: "#1c2036" }, bottom: { kind: "jogger", colour: "#d6ad80", panel: "#c49a6c" } },
  { top: { kind: "polo", colour: "#c2b3a2" }, bottom: { kind: "jogger", colour: "#8f8c88", melange: true } },
];
