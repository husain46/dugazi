// Tileable textures built once on the CPU (no downloads, no shader-side noise): small shaders compile fast on
// ANGLE/D3D and run cheap on phones. Raw RGBA bytes; each scene wraps them in a three DataTexture.

export const TEX = 256;
/** Knit stitches across one tile (square cells; stretch them in the shader). */
export const KNIT_CELLS = 8;

// lattice values per (seed, period): a lookup instead of a sin() hash in the inner loop
const tables = new Map<number, Float32Array>();
const table = (seed: number, period: number) => {
  const key = seed * 4096 + period;
  let t = tables.get(key);
  if (!t) {
    let a = key * 2654435761;
    t = Float32Array.from({ length: period * period }, () => {
      a = (a + 0x6d2b79f5) | 0; // mulberry32
      let r = Math.imul(a ^ (a >>> 15), 1 | a);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    });
    tables.set(key, t);
  }
  return t;
};
/** Value noise that tiles every `period` lattice cells (x, y ≥ 0). */
const vnoise = (x: number, y: number, seed: number, period: number) => {
  const t = table(seed, period);
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const x0 = xi % period;
  const y0 = (yi % period) * period;
  const x1 = (xi + 1) % period;
  const y1 = ((yi + 1) % period) * period;
  const a = t[y0 + x0];
  const b = t[y0 + x1];
  const c = t[y1 + x0];
  const d = t[y1 + x1];
  return a + (b - a) * sx + (c - a + (a - b - c + d) * sx) * sy;
};
const fbm = (u: number, v: number, seed: number, base: number) => {
  let s = 0;
  let amp = 0.5;
  let f = base;
  for (let o = 0; o < 4; o++) {
    s += amp * vnoise(u * f, v * f, seed + o, f);
    f *= 2;
    amp *= 0.5;
  }
  return s / 0.9375;
};
const COS = Math.cos(0.5);
const SIN = Math.sin(0.5);

/** Runs fn(row) for every row, yielding to the browser every ~6 ms, so building a texture never drops a frame. */
async function rows(n: number, fn: (y: number) => void) {
  const idle = () =>
    new Promise<void>((r) => (typeof requestIdleCallback === "function" ? requestIdleCallback(() => r(), { timeout: 120 }) : setTimeout(r, 0)));
  let t = performance.now();
  for (let y = 0; y < n; y++) {
    fn(y);
    if (performance.now() - t > 6) {
      await idle();
      t = performance.now();
    }
  }
}

let knit: Promise<Uint8Array> | null = null;
/** Jersey knit: rgb = normal, a = height (V-shaped stitches: two slanted loops per cell, plus fibre fuzz). */
export const knitData = () => (knit ??= buildKnit());
async function buildKnit() {
  const h = new Float32Array(TEX * TEX);
  const leg = (cx: number, cy: number, s: number) => {
    let qx = cx - (0.5 + s * 0.22);
    let qy = cy - 0.5;
    [qx, qy] = [COS * qx - s * SIN * qy, s * SIN * qx + COS * qy]; // rotate by s·0.5 rad
    const dx = qx / 0.25;
    const dy = qy / 0.62;
    return Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy));
  };
  const stitch = (cx: number, cy: number) => Math.max(leg(cx, cy, -1), leg(cx, cy, 1));
  await rows(TEX, (y) => {
    for (let x = 0; x < TEX; x++) {
      const cx = ((x / TEX) * KNIT_CELLS) % 1;
      const cy = ((y / TEX) * KNIT_CELLS) % 1;
      const s = Math.max(stitch(cx, cy), Math.max(stitch(cx, cy + 1), stitch(cx, cy - 1)) * 0.92);
      h[y * TEX + x] = s * (0.8 + 0.3 * fbm(x / TEX, y / TEX, 9, 32));
    }
  });
  const out = new Uint8Array(TEX * TEX * 4);
  const at = (x: number, y: number) => h[((y + TEX) % TEX) * TEX + ((x + TEX) % TEX)];
  await rows(TEX, (y) => {
    for (let x = 0; x < TEX; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * 2.2;
      const dy = (at(x, y + 1) - at(x, y - 1)) * 2.2;
      const l = Math.sqrt(dx * dx + dy * dy + 1);
      const i = (y * TEX + x) * 4;
      out[i] = ((-dx / l) * 0.5 + 0.5) * 255;
      out[i + 1] = ((-dy / l) * 0.5 + 0.5) * 255;
      out[i + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      out[i + 3] = Math.min(1, at(x, y)) * 255;
    }
  });
  return out;
}

let noise: Promise<Uint8Array> | null = null;
/** Smooth tileable fbm noise, three independent channels (r, g, b). */
export const noiseData = () => (noise ??= buildNoise());
async function buildNoise() {
  const out = new Uint8Array(TEX * TEX * 4);
  await rows(TEX, (y) => {
    for (let x = 0; x < TEX; x++) {
      const i = (y * TEX + x) * 4;
      for (let c = 0; c < 3; c++) out[i + c] = fbm(x / TEX, y / TEX, c * 17, 4) * 255;
      out[i + 3] = 255;
    }
  });
  return out;
}
