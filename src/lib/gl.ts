import { gsap } from "gsap";

/** A live WebGL scene: its own canvas + renderer. Created on demand, thrown away when far. */
export type Live = {
  canvas: HTMLCanvasElement;
  /** Draw one frame (called every tick while on screen). */
  frame(time: number): void;
  resize(width: number, height: number): void;
  dispose(): void;
  /** Resolves when the shaders are compiled (three's compileAsync, off the main thread where supported). */
  ready?: Promise<unknown>;
};

type Holder = { release(): void; centre(): boolean };

// last scroll time (for warm-ups that should wait until the user pauses)
let lastScroll = 0;
if (typeof window !== "undefined") addEventListener("scroll", () => (lastScroll = performance.now()), { passive: true, capture: true });
// Safari has no requestIdleCallback
const whenIdle = (cb: () => void): number => (typeof requestIdleCallback === "function" ? requestIdleCallback(cb) : setTimeout(cb, 200) as unknown as number);
const cancelIdle = (id: number) => (typeof cancelIdleCallback === "function" ? cancelIdleCallback(id) : clearTimeout(id));
let holder: Holder | null = null;

/**
 * For effects that manage their own context (the hero lens): take the slot now (whoever held it lets go first).
 * `release` must destroy the context synchronously. Returns a function that gives the slot back.
 */
export function claimGL(release: () => void) {
  const h: Holder = { release, centre: () => false };
  if (holder !== h) holder?.release();
  holder = h;
  return () => {
    if (holder === h) holder = null;
  };
}

/** WebGL2 exists in this browser (three needs it). Creates no context: if creation still fails, mountGL calls onFail. */
export const hasWebGL = () => typeof window !== "undefined" && "WebGL2RenderingContext" in window;

/** Device pixel ratio, capped (2 desktop, 1.5 phones by default). */
export const dprCap = (desktop = 2, mobile = 1.5) => Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? mobile : desktop);

/**
 * Mounts a WebGL scene into `host` while it is near the viewport, with ONE live context on the page at a time.
 * - Within `prefetch`: runs `create()` (modules, images, data; no GL), once.
 * - Within `margin`: claims the slot (the newest claimant wins), builds the context, waits for the shaders, then
 *   shows the canvas and ticks while on screen.
 * - Losing the slot while still visible: the last frame is copied to a 2D still, then the context is destroyed.
 * - Crossing the middle of the screen while frozen: takes the slot back.
 * - Far: destroyed, still dropped.
 */
export function mountGL(
  host: HTMLElement,
  /** Loads what the scene needs (no GL yet), then returns a builder that makes the context synchronously. */
  create: () => Promise<() => Live>,
  {
    margin = "20% 0px",
    prefetch = "150% 0px",
    warm,
    animate = true,
    onFail,
    onFreeze,
  }: {
    margin?: string;
    prefetch?: string;
    /** Within this range, while no other scene holds the slot and the user has stopped scrolling: build the
     *  context + compile the shaders early, off screen (a cold compile can take ~0.5 s; better now than on arrival). */
    warm?: string;
    animate?: boolean;
    /** WebGL could not start: show the scene's still. */
    onFail?: () => void;
    /** About to freeze into a still: settle the scene's state first (e.g. finish a lagging scrub). */
    onFreeze?: () => void;
  } = {},
) {
  let live: Live | null = null;
  let shown = false; // compiled + on the page
  let still: HTMLCanvasElement | null = null;
  let token = 0;
  let onScreen = false;
  let near = false;
  let atCentre = false;
  let dead = false;
  let prep: Promise<() => Live> | null = null;
  const load = () => (prep ??= create());

  const tick = () => {
    if (shown) live?.frame(performance.now());
  };
  const loop = (on: boolean) => {
    gsap.ticker.remove(tick);
    if (on && shown && animate) gsap.ticker.add(tick);
  };
  const fail = () => {
    dead = true;
    stop(false);
    onFail?.();
  };

  const self: Holder = { release: () => stop(true), centre: () => atCentre };

  const start = async () => {
    if (dead || live) return;
    // the scene on the screen's centre line keeps the context against a neighbour that is only near (after a jump,
    // deferred scenes set up in quick succession and the last claimant would otherwise win)
    if (holder && holder !== self && holder.centre() && !atCentre) return;
    if (holder !== self) holder?.release();
    holder = self;
    const my = ++token;
    try {
      const build = await load();
      // released while loading: never make the context (so two never exist at once)
      if (dead || my !== token || holder !== self) return;
      live = build();
      live.resize(host.clientWidth, host.clientHeight);
      // a shader that never finishes compiling (driver bug, failed link) must not leave a blank scene
      await Promise.race([live.ready, new Promise((_, no) => setTimeout(() => no(new Error("compile timeout")), 10000))]);
    } catch {
      // no usable WebGL (blocklisted GPU, context limit): the scene shows its still instead
      return fail();
    }
    if (dead || my !== token || !live) return;
    Object.assign(live.canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", display: "block" });
    host.prepend(live.canvas);
    shown = true;
    live.frame(performance.now());
    still?.remove();
    still = null;
    loop(onScreen);
  };

  const stop = (freeze: boolean) => {
    token++;
    if (holder === self) holder = null;
    if (!live) return;
    loop(false);
    if (freeze && shown) {
      // copy the last frame (same task as the draw, so the drawing buffer is still valid), at 1× to save memory
      const w = host.clientWidth;
      const h = host.clientHeight;
      still = document.createElement("canvas");
      still.width = w;
      still.height = h;
      Object.assign(still.style, { position: "absolute", inset: "0", width: "100%", height: "100%" });
      try {
        onFreeze?.();
        live.frame(performance.now());
        still.getContext("2d")?.drawImage(live.canvas, 0, 0, w, h);
        host.prepend(still);
      } catch {
        // a failed still never blocks the release below
      }
    }
    live.dispose();
    live.canvas.remove();
    live = null;
    shown = false;
  };

  const prefetchIO = new IntersectionObserver(([e]) => e.isIntersecting && void load().catch(fail), { rootMargin: prefetch });
  const nearIO = new IntersectionObserver(
    ([e]) => {
      near = e.isIntersecting;
      if (near) void start();
      else {
        stop(false);
        still?.remove();
        still = null;
      }
    },
    { rootMargin: margin },
  );
  const screenIO = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    loop(onScreen);
  });
  // the middle line of the screen: whoever is there owns the context
  const centreIO = new IntersectionObserver(([e]) => {
    atCentre = e.isIntersecting;
    if (atCentre && near && !live) void start();
  }, {
    rootMargin: "-50% 0px -50% 0px",
  });
  let idleId = 0;
  const warmIO =
    warm &&
    new IntersectionObserver(
      ([e]) => {
        cancelIdle(idleId);
        if (!e.isIntersecting) return;
        const tryWarm = () => {
          if (dead || live || near || holder) return;
          if (performance.now() - lastScroll < 400) idleId = whenIdle(tryWarm); // still scrolling: wait for a pause
          else void start();
        };
        idleId = whenIdle(tryWarm);
      },
      { rootMargin: warm },
    );
  const ios = [prefetchIO, nearIO, screenIO, centreIO, ...(warmIO ? [warmIO] : [])];
  for (const io of ios) io.observe(host);
  const ro = new ResizeObserver(() => live && (live.resize(host.clientWidth, host.clientHeight), shown && live.frame(performance.now())));
  ro.observe(host);

  return {
    /** Redraw once (e.g. after a change while the ticker is off). */
    draw: () => {
      if (shown) live?.frame(performance.now());
    },
    destroy: () => {
      dead = true;
      for (const io of ios) io.disconnect();
      cancelIdle(idleId);
      ro.disconnect();
      stop(false);
      still?.remove();
    },
  };
}
