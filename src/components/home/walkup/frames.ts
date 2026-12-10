// Walk-up frame store. Compressed webp frames are fetched per look, only for the looks near the scroll position
// (the current one, and the next once the current is half way). They are decoded off the main thread
// (createImageBitmap) only in a small window around the frame on screen, and closed again when they fall outside
// the memory budget or the section leaves the screen. Compressed bytes stay cached, so scrolling back is instant.

export type Pic = ImageBitmap | HTMLImageElement;

/** Pixel size of a frame / poster. */
export const dims = (p: Pic): [number, number] =>
  p instanceof HTMLImageElement ? [p.naturalWidth, p.naturalHeight] : [p.width, p.height];

/** Decode a blob without blocking the main thread (ImageBitmap; Image.decode() as a fallback). */
async function decodeBlob(b: Blob): Promise<Pic> {
  // opaque sRGB webp: skip colour conversion (cheaper decode)
  if (typeof createImageBitmap === "function") return createImageBitmap(b, { colorSpaceConversion: "none" });
  const img = new Image();
  img.src = URL.createObjectURL(b);
  await img.decode();
  URL.revokeObjectURL(img.src);
  return img;
}

export async function loadPic(url: string): Promise<Pic> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  return decodeBlob(await r.blob());
}

const close = (p: Pic) => {
  if (!(p instanceof HTMLImageElement)) p.close();
};

// ImageBitmap.close() is slow-ish on the main thread (measured ~1.6ms each, 278 per walk), so evicted frames are
// closed in idle time, a few at a time, never inside a scroll frame.
const graveyard: Pic[] = [];
let reaping = false;
const idle = (fn: (d?: IdleDeadline) => void) =>
  typeof requestIdleCallback === "function" ? requestIdleCallback(fn, { timeout: 1000 }) : setTimeout(fn, 100);
function reap(d?: IdleDeadline) {
  reaping = false;
  let n = 0;
  while (graveyard.length && (d ? d.timeRemaining() > 2 : n < 6)) {
    close(graveyard.pop()!);
    n++;
  }
  if (graveyard.length) bury();
}
function bury(...pics: Pic[]) {
  graveyard.push(...pics);
  if (!reaping && graveyard.length) {
    reaping = true;
    idle(reap);
  }
}

export function createFrameStore({
  base,
  counts,
  budget,
  nextAt = 0.5,
  onChange,
}: {
  base: (look: number) => string; // folder holding frame_001.webp …
  counts: number[]; // frames per look (0 = no clip / low-end)
  budget: number; // max decoded frames held at once
  nextAt?: number; // look progress at which the next look starts loading
  onChange: () => void; // a frame became available or went away → redraw
}) {
  const blobs = counts.map((n) => new Array<Blob | undefined>(n));
  const fetching = new Set<number>();
  const pics = new Map<number, Pic>(); // key = look * 1000 + index
  const decoding = new Set<number>();
  const drawn = new Map<number, number>(); // look → index shown in the last draw
  const last = new Map<number, number>(); // look → previous index (scroll direction)
  let extra: [number, number][] = []; // frames to have ready before they are shown (the next look's first frame)
  let alive = true;
  const key = (look: number, i: number) => look * 1000 + i;
  const PARALLEL = 3;

  function fetchLook(look: number) {
    const n = counts[look];
    if (!n || fetching.has(look)) return;
    fetching.add(look);
    // coarse to fine: every 8th frame first, so a fast scroll always has something close
    const order: number[] = [];
    for (const step of [8, 4, 2, 1]) for (let i = 0; i < n; i += step) if (!order.includes(i)) order.push(i);
    let k = 0;
    const worker = async () => {
      while (alive && k < order.length) {
        const i = order[k++];
        try {
          const r = await fetch(`${base(look)}/frame_${String(i + 1).padStart(3, "0")}.webp`);
          if (r.ok) blobs[look][i] = await r.blob();
        } catch {}
        pump();
      }
    };
    for (let w = 0; w < PARALLEL; w++) void worker();
  }

  async function decode(look: number, i: number) {
    const k = key(look, i);
    decoding.add(k);
    try {
      const pic = await decodeBlob(blobs[look][i]!);
      if (!alive) return bury(pic);
      pics.set(k, pic);
      trim();
      onChange();
    } catch {
    } finally {
      decoding.delete(k);
      if (alive) pump();
    }
  }

  /** Distance of a decoded frame from what's needed (other looks are far). */
  function distance(k: number) {
    const look = Math.floor(k / 1000);
    const i = k % 1000;
    let d = 1e6;
    for (const [l, j] of drawn) if (l === look) d = Math.min(d, Math.abs(i - j));
    for (const [l, j] of extra) if (l === look) d = Math.min(d, Math.abs(i - j) + 2);
    return d;
  }

  function trim() {
    if (pics.size <= budget) return;
    const order = [...pics.keys()].sort((a, b) => distance(b) - distance(a));
    for (const k of order.slice(0, pics.size - budget)) {
      bury(pics.get(k)!);
      pics.delete(k);
    }
  }

  /** Decode the frames closest to what's shown, ahead of the scroll direction first. */
  function pump() {
    if (!alive) return;
    // the windows share the budget, so decoding never fights eviction
    const ahead = Math.min(8, Math.floor(budget / 8)); // the next look's first frames
    const win = Math.max(1, Math.floor((budget - (ahead + 2) * extra.length) / (2 * Math.max(1, drawn.size))) - 1);
    const anchors: [number, number, number][] = [
      ...[...drawn].map(([l, i]) => [l, i, win] as [number, number, number]),
      ...extra.map(([l, i]) => [l, i + Math.floor(ahead / 2), Math.ceil(ahead / 2)] as [number, number, number]),
    ];
    for (const [look, i, win] of anchors) {
      fetchLook(look);
      const n = counts[look];
      const dir = i >= (last.get(look) ?? i) ? 1 : -1;
      for (let d = 0; d <= win; d++) {
        for (const j of d ? [i + dir * d, i - dir * d] : [i]) {
          if (decoding.size >= PARALLEL) return;
          const k = key(look, j);
          if (j < 0 || j >= n || pics.has(k) || decoding.has(k) || !blobs[look][j]) continue;
          void decode(look, j);
        }
      }
    }
  }

  let pumpQueued = false;
  return {
    /** Start of a draw: the frames requested from here on are the ones on screen. */
    begin() {
      for (const [l, i] of drawn) last.set(l, i);
      drawn.clear();
    },
    /** Nearest decoded frame to f (0..1) of a look; undefined → use the poster. */
    frame(look: number, f: number): Pic | undefined {
      const n = counts[look];
      if (!n) return;
      const i = Math.round(f * (n - 1));
      drawn.set(look, i);
      if (!pumpQueued) {
        pumpQueued = true;
        queueMicrotask(() => {
          pumpQueued = false;
          pump();
        });
      }
      for (let d = 0; d < n; d++) {
        const p = pics.get(key(look, i - d)) ?? pics.get(key(look, i + d));
        if (p) return p;
      }
    },
    /** Where the scroll is: fetch this look (and the next one from `nextAt`), and have the next look's first frame ready. */
    plan(look: number, progress: number, lineup: boolean) {
      fetchLook(look);
      const next = !lineup && progress >= nextAt && look < counts.length - 1 ? look + 1 : -1;
      if (next >= 0) fetchLook(next);
      extra = next >= 0 ? [[next, 0]] : [];
      pump();
    },
    /** Off screen: free every decoded frame (posters live elsewhere). */
    release() {
      bury(...pics.values());
      pics.clear();
      onChange();
    },
    destroy() {
      alive = false;
      bury(...pics.values());
      pics.clear();
    },
  };
}
