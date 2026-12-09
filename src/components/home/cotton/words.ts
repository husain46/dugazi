/** "ONLY COTTON ALLOWED" layout, shared by the particle targets and the static still (so both match exactly). */
export type Words = { lines: string[]; size: number; cap: number; gap: number; top: number; bottom: number; font: string };

/** The Anton family as next/font registered it. */
export const anton = () => getComputedStyle(document.documentElement).getPropertyValue("--font-anton").trim() || "Impact, sans-serif";

/** Waits for Anton so canvas text uses it. */
export const antonReady = async () => {
  const font = `100px ${anton()}`;
  await document.fonts.load(font).catch(() => {});
  return font;
};

export function wordsLayout(W: number, H: number): Words {
  const one = W / H > 1.15;
  const lines = one ? ["ONLY COTTON ALLOWED"] : ["ONLY", "COTTON", "ALLOWED"];
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = `100px ${anton()}`;
  const m = ctx.measureText("O");
  const cap100 = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const wide = Math.max(...lines.map((l) => ctx.measureText(l).width));
  let size = ((one ? 0.82 : 0.84) * W * 100) / wide;
  const block = (s: number) => (lines.length * cap100 * s) / 100 + (lines.length - 1) * 0.16 * (cap100 * s) / 100;
  const max = one ? 0.26 * H : 0.42 * H;
  if (block(size) > max) size *= max / block(size);
  const cap = (cap100 * size) / 100;
  const h = block(size);
  const top = H * (one ? 0.43 : 0.41) - h / 2;
  return { lines, size, cap, gap: 0.16 * cap, top, bottom: top + h, font: `${size}px ${anton()}` };
}

/** Draws the words (cream, or any fill) into a 2D context at CSS-pixel scale `k`. */
export function drawWords(ctx: CanvasRenderingContext2D, w: Words, W: number, k = 1, fill = "#fff3d6") {
  ctx.save();
  ctx.scale(k, k);
  ctx.font = w.font;
  ctx.fillStyle = fill;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  w.lines.forEach((l, i) => ctx.fillText(l, W / 2, w.top + w.cap * (i + 1) + w.gap * i));
  ctx.restore();
}
