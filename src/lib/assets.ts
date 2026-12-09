// Server only (node:fs). Import from server components.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** Returns the public URL if the file exists in /public (checked at build / render), else null. */
export function asset(path: string) {
  return existsSync(join(process.cwd(), "public", path)) ? path : null;
}

/** Reads a JSON file from /public (e.g. walkup/frames.json written by scripts/frames.mjs), or returns the fallback. */
export function publicJson<T>(path: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), "public", path), "utf8")) as T;
  } catch {
    return fallback;
  }
}

/** File names in a /public folder (empty if it doesn't exist). */
export function publicDir(path: string) {
  try {
    return readdirSync(join(process.cwd(), "public", path));
  } catch {
    return [];
  }
}

/** Pixel size of a /public .webp (VP8X / VP8L / VP8 header), or null. Read as a latin1 string: a Buffer read
 *  trips Next's prerender clock check. */
export function webpSize(path: string): { w: number; h: number } | null {
  try {
    const s = readFileSync(join(process.cwd(), "public", path), "latin1");
    const u = (i: number, n: number) => [...Array(n)].reduce((v, _, k) => v + s.charCodeAt(i + k) * 256 ** k, 0);
    const kind = s.slice(12, 16);
    if (kind === "VP8X") return { w: 1 + u(24, 3), h: 1 + u(27, 3) };
    if (kind === "VP8L") {
      const n = u(21, 4);
      return { w: 1 + (n & 0x3fff), h: 1 + ((n >>> 14) & 0x3fff) };
    }
    if (kind === "VP8 ") return { w: u(26, 2) & 0x3fff, h: u(28, 2) & 0x3fff };
  } catch {}
  return null;
}
