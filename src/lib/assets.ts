// Server only (node:fs). Import from server components.
import { existsSync } from "node:fs";
import { join } from "node:path";

/** Returns the public URL if the file exists in /public (checked at build / render), else null. */
export function asset(path: string) {
  return existsSync(join(process.cwd(), "public", path)) ? path : null;
}
