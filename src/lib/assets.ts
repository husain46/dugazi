// Server only (node:fs). Import from server components.
import { existsSync, readFileSync } from "node:fs";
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
