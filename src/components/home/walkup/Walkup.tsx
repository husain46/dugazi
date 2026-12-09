"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Button from "@/components/ui/Button";
import SlashLabel from "@/components/ui/SlashLabel";
import { formatPrice, getProduct, looks } from "@/data/products";
import { scrub } from "@/components/SmoothScroll";
import { finePointer, lowEnd, reducedMotion } from "@/lib/motion";
import type { FigureLook } from "./figure";
import { createFrameStore, loadPic, type Pic } from "./frames";
import Lineup, { Thumb, type Piece } from "./Lineup";
import { createRenderer, EXIT, LINEUP, LINEUP_AT, lookAt, SEG, TOTAL, type Layout, type Rect, type Settle } from "./scene";
import { useLive } from "@/lib/useLive";

gsap.registerPlugin(ScrollTrigger);

/** frames.json written by scripts/frames.mjs. */
export type WalkupMedia = {
  mobileWindow?: number;
  clips: Record<string, { desktop: number; mobile: number; poster?: boolean; settle?: Settle }>;
  lineup: { desktop: string; mobile: string; matte?: string | null } | null;
};

// How each placeholder figure is dressed (colours sampled from the real product photos / lineup).
const FIGS: FigureLook[] = [
  { top: { kind: "polo", colour: "#4f9e6a", stripes: ["#4f9e6a", "#3d6cc4"], collar: "#efe4c9" }, bottom: { kind: "jogger", colour: "#1a191b" } },
  { top: { kind: "oversized", colour: "#d9c7a6" }, bottom: { kind: "jogger", colour: "#d6ad80", panel: "#c49a6c" } },
  { top: { kind: "polo", colour: "#c9dcd3" }, bottom: { kind: "jogger", colour: "#1a191b" } },
  { top: { kind: "polo", colour: "#1c2036" }, bottom: { kind: "jogger", colour: "#d6ad80", panel: "#c49a6c" } },
  { top: { kind: "polo", colour: "#c2b3a2" }, bottom: { kind: "jogger", colour: "#8f8c88", melange: true } },
];
const LINES = ["Born on the court.", "Only cotton allowed.", "Gets softer every wash.", "Honestly made.", "Made in India."];
const pad = (n: number) => String(n).padStart(2, "0");
/** Scroll per timeline unit, in screen heights. */
const SCROLL = { desktop: 0.7, mobile: 0.42 };
const idle = () => typeof requestIdleCallback === "function"; // not in Safari < 18
const onIdle = (fn: () => void): number => (idle() ? requestIdleCallback(fn, { timeout: 1500 }) : window.setTimeout(fn, 200));
const cancelIdle = (id: number) => (idle() ? cancelIdleCallback(id) : clearTimeout(id));

/**
 * Scene 4: the walk-up. Pinned; scroll walks each model from the back of the studio to camera, he poses,
 * steps aside in a cotton dissolve, the next walks up. Ends with all five in one line on a reflective floor.
 * Real clips (walkup/model-N.mp4 → frames) replace the drawn figures per look; lineup.jpg replaces the drawn line.
 * Scene 5 (the lineup): hover a model (tap on touch) → spotlight, dots, cards → product page / bag.
 */
export default function Walkup({ media, photos }: { media: WalkupMedia; photos: { top: string | null; bottom: string | null }[] }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useLive(root, "0px");
  const canvas = useRef<HTMLCanvasElement>(null);
  const focusRef = useRef<(i: number) => void>(() => {});
  const [lr, setLr] = useState<{ rect: Rect; touch: boolean } | null>(null);

  const pieces: Piece[][] = looks.map((l, i) =>
    [l.top, l.bottom].map((item, j) => ({
      ...item,
      product: getProduct(item.slug)!,
      swatch: j ? FIGS[i].bottom.colour : FIGS[i].top.colour,
      photo: j ? photos[i].bottom : photos[i].top,
    })),
  );

  useEffect(() => {
    const el = root.current!;
    const st = stage.current!;
    const cv = canvas.current!;
    const q = gsap.utils.selector(el);
    const still = reducedMotion();
    const mobile = window.innerWidth < 768;
    const light = lowEnd(); // posters only, no frame sequences

    // ---- media: posters first; frames per look near the scroll position, decoded in a window (frames.ts) ----
    const dir = (i: number) => `/assets/walkup/model-${i + 1}${mobile ? "/m" : ""}`;
    const counts = [0, 1, 2, 3, 4].map((i) => {
      const c = media.clips[i + 1];
      return c && !light && !still ? (mobile ? c.mobile : c.desktop) : 0;
    });
    const posters: (Pic | undefined)[] = [];
    const hasClip = (i: number) => counts[i] > 0 || !!media.clips[i + 1]?.poster;
    let lineupImg: HTMLImageElement | undefined;
    let matteImg: HTMLImageElement | undefined;
    let visible = false;
    let t = still ? TOTAL : 0;
    let raf = 0;
    const draw = () => {
      raf = 0;
      if (visible) r.draw(t, hasClip);
    };
    const queue = () => void (raf ||= requestAnimationFrame(draw));
    const changed = () => {
      r.invalidate();
      queue();
    };
    // decoded-frame budget: desktop ~320 MB (more than a whole look, so it decodes ahead and evicts only behind),
    // phones ~58 MB
    const store = createFrameStore({ base: dir, counts, budget: mobile ? 40 : 96, onChange: changed });
    const r = createRenderer(cv, {
      looks: FIGS,
      begin: store.begin,
      frame: store.frame,
      count: (look) => counts[look],
      poster: (look) => posters[look],
      settle: (look) => media.clips[look + 1]?.settle,
      window: mobile ? (media.mobileWindow ?? 1) : 1,
      lite: light,
      lineup: () => lineupImg,
      matte: () => matteImg,
    });
    let L: Layout;

    // spotlight per lineup model, tweened
    const amt = [0, 0, 0, 0, 0].map(() => ({ v: 0 }));
    focusRef.current = (i) =>
      amt.forEach((a, k) =>
        gsap.to(a, {
          v: k === i ? 1 : 0,
          duration: still ? 0 : 0.5,
          ease: "power2.out",
          overwrite: true,
          onUpdate: () => (r.setFocus(k, a.v), queue()),
          onComplete: () => (r.setFocus(k, a.v), queue()),
        }),
      );

    const loadImg = (url: string) => {
      const img = new window.Image();
      img.src = url;
      return img.decode().then(() => img);
    };
    const skip = () => {};
    // build the lineup plate + poster studio strips while the browser is idle, not on the frame they're first needed
    let idleId = 0;
    const prewarm = () => {
      cancelIdle(idleId);
      idleId = onIdle(() => r.prewarm());
    };
    // a screen ahead: posters, the lineup still, and look 1's frames (not on first view)
    let loading = false;
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || loading) return;
        loading = true;
        near.disconnect();
        [0, 1, 2, 3, 4].forEach((i) => {
          if (media.clips[i + 1]?.poster) loadPic(`${dir(i)}/poster.webp`).then((p) => ((posters[i] = p), prewarm(), changed()), skip);
        });
        if (media.lineup) {
          loadImg(mobile ? media.lineup.mobile : media.lineup.desktop).then((img) => ((lineupImg = img), prewarm(), changed()), skip);
          if (media.lineup.matte) loadImg(media.lineup.matte).then((img) => ((matteImg = img), changed()), skip);
        }
        if (!still) store.plan(lookAt(t), 0, false);
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(el);
    // draw only while (nearly) on screen; free decoded frames once it's well past
    const onScreen = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        if (visible) changed();
        else store.release();
      },
      { rootMargin: "25% 0px" },
    );
    onScreen.observe(st);

    // ---- layout ----
    const place = () => {
      L = r.resize(st.clientWidth, st.clientHeight);
      q("[data-slot]").forEach((n, k) => Object.assign(n.style, { left: `${L.slots[k]}px`, top: `${L.lineFeet + (L.mobile ? 14 : 22)}px` }));
      const head = media.lineup ? L.lr.y + LINEUP.head * L.lr.h : L.lineFeet - L.lineH * 1.03;
      q("[data-line-title]")[0].style.bottom = `${L.h - head + (L.mobile ? 18 : 30)}px`;
      setLr({ rect: L.lr, touch: L.mobile || !finePointer() });
      prewarm();
      queue();
    };
    place();
    const ro = new ResizeObserver(() => {
      if (window.innerWidth < 768 !== mobile) return location.reload(); // switch frame sets (rare: rotate / resize across the breakpoint)
      place();
    });
    ro.observe(st);

    const cleanup = () => {
      near.disconnect();
      onScreen.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
      cancelIdle(idleId);
      store.destroy();
      amt.forEach((a) => gsap.killTweensOf(a));
    };

    if (still) {
      gsap.set(q("[data-lineup]"), { autoAlpha: 1 });
      gsap.set(q("[data-hint], [data-hud]"), { autoAlpha: 0 });
      return cleanup;
    }

    // ---- timeline (units = seconds), scrubbed across the section while the stage is sticky ----
    const ctx = gsap.context(() => {
      const count = q("[data-count]")[0];
      const bars = q("[data-bar]");
      let shown = -1;
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        onUpdate() {
          t = tl.time();
          const i = lookAt(t);
          if (i !== shown) count.textContent = pad(i + 1);
          shown = i;
          bars.forEach((b, k) => gsap.set(b, { scaleX: Math.min(1, Math.max(0, (t - k * SEG) / SEG)) }));
          store.plan(i, (t - i * SEG) / SEG, t >= LINEUP_AT);
          queue();
        },
        scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: scrub() },
      });

      q("[data-look]").forEach((block, i) => {
        const t0 = i * SEG;
        const parts = block.querySelectorAll("[data-in]");
        tl.fromTo(block, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12, ease: "none" }, t0 + 0.55)
          .fromTo(parts, { yPercent: 60, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.3, stagger: 0.04 }, t0 + 0.55)
          .to(block, { autoAlpha: 0, y: -24, duration: i < 4 ? EXIT * 0.5 : 0.25, ease: "power2.in" }, t0 + SEG + 0.02);
      });
      tl.to(q("[data-hud]"), { autoAlpha: 0, duration: 0.3 }, LINEUP_AT + 0.1)
        .fromTo(q("[data-lineup]"), { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, LINEUP_AT + 0.35)
        .from(q("[data-lineup-in]"), { yPercent: 110, autoAlpha: 0, duration: 0.35, stagger: 0.06 }, LINEUP_AT + 0.35)
        .to(q("[data-hint]"), { autoAlpha: 0, duration: 0.2 }, 0.15)
        .set({}, {}, TOTAL);
      if (!media.lineup) tl.from(q("[data-slot]"), { autoAlpha: 0, duration: 0.25, stagger: 0.05 }, LINEUP_AT + 0.6);
    }, el);

    return () => {
      ctx.revert();
      cleanup();
    };
  }, [media]);

  return (
    // The section is as tall as the scroll it takes; the stage sticks to the screen meanwhile (no JS pin:
    // no pin-spacer, no width measured under the preloader, no layout shift when it starts/ends).
    <section
      ref={root}
      id="walkup"
      aria-label="The walk-up — Record 03 lineup"
      className="relative h-(--walk-m) bg-nero motion-reduce:h-svh md:h-(--walk-d)"
      style={{ "--walk-m": `${(1 + TOTAL * SCROLL.mobile) * 100}svh`, "--walk-d": `${(1 + TOTAL * SCROLL.desktop) * 100}svh` } as CSSProperties}
    >
      <div ref={stage} className="sticky top-0 h-svh overflow-hidden">
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />

        {/* HUD: section label + look counter */}
        <div data-hud className="absolute inset-x-0 top-[88px] z-10 mx-auto flex max-w-[1400px] items-start justify-between px-5 md:top-[104px] md:px-10">
          <SlashLabel parts={["Record 03", "Walk-up"]} className="whitespace-nowrap text-cream-2" />
          <div className="flex flex-col items-end gap-2.5">
            <p className="font-mono text-[11px] tracking-[0.22em] text-cream-2">
              <span data-count className="text-cream">01</span> / 05
            </p>
            <div aria-hidden className="flex gap-1.5">
              {looks.map((l) => (
                <span key={l.model} className="block h-px w-6 bg-cream/20 md:w-9">
                  <span data-bar className="block h-full origin-left scale-x-0 bg-cream" />
                </span>
              ))}
            </div>
          </div>
        </div>

        <p data-hint className="absolute inset-x-0 bottom-8 z-10 text-center font-mono text-[10px] uppercase tracking-[0.3em] text-cream-2/70">
          Scroll — they walk up
        </p>

        {/* one block per look */}
        {looks.map((l, i) => {
          const total = pieces[i].reduce((s, p) => s + p.product.price, 0);
          return (
            <div key={l.model} data-look className="invisible pointer-events-none absolute inset-0 z-10">
              {/* left: look number + line */}
              <div className="walk-copy absolute bottom-[168px] left-5 md:bottom-auto md:left-10 md:top-[30%] lg:left-[max(40px,calc(50vw-660px))]">
                <p data-in className="mb-[clamp(10px,1.1vw,18px)] font-mono text-[11px] uppercase tracking-[0.3em] text-tan">Look</p>
                <p data-in className="font-display text-[clamp(64px,10vw,168px)] uppercase leading-[0.86] text-cream">{pad(i + 1)}</p>
                <p data-in className="mt-3 max-w-[11ch] font-serif text-[clamp(22px,2.4vw,36px)] italic leading-[1.05] text-cream-2 max-md:hidden">
                  {LINES[i]}
                </p>
              </div>

              {/* right (desktop) / bottom (mobile): the pieces */}
              <div className="pointer-events-auto absolute inset-x-3 bottom-3 md:inset-x-auto md:bottom-auto md:right-10 md:top-[30%] md:w-[320px] lg:right-[max(40px,calc(50vw-660px))]">
                {/* solid tint, no backdrop blur: the canvas under it repaints on every scroll frame */}
                <div data-in className="rounded-[18px] border border-cream/14 bg-[rgb(34_5_11/0.88)] p-3 md:p-4">
                  <p className="mb-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-cream-2/80 md:mb-3">
                    <span>Look {pad(i + 1)}</span>
                    <span className="text-tan">{l.top.slug.includes("polo") ? "Polo" : "Tee"} + {pieces[i][1].product.category}</span>
                  </p>
                  <ul className="grid grid-cols-2 gap-2 md:grid-cols-1 md:gap-3">
                    {pieces[i].map((p) => (
                      <li key={p.slug} className="flex items-center gap-2.5 md:gap-3">
                        <Thumb piece={p} className="h-[52px] w-[42px] md:h-[76px] md:w-[61px]" />
                        <span className="min-w-0">
                          <span className="block truncate text-[12px] font-medium leading-tight text-cream md:text-[14px]">{p.product.name}</span>
                          <span className="mt-0.5 block truncate font-mono text-[9px] uppercase tracking-[0.14em] text-cream-2/70 md:text-[10px]">
                            {p.colour} · {p.product.gsm} GSM
                          </span>
                          <span className="mt-1 block font-mono text-[11px] text-cream md:text-[12px]">{formatPrice(p.product.price)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 flex items-center justify-between border-t border-cream/15 pt-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-cream-2 md:mt-4 md:pt-3">
                    <span>Full look</span>
                    <span className="text-[12px] text-cream">{formatPrice(total)}</span>
                  </p>
                </div>
              </div>
            </div>
          );
        })}

        {/* end: the lineup */}
        <div data-lineup className="invisible absolute inset-0 z-10">
          <div data-line-title className="pointer-events-none absolute inset-x-0 text-center">
            <p className="overflow-hidden font-mono text-[11px] uppercase tracking-[0.3em] text-cream-2/80">
              <span data-lineup-in className="block">DUGAZI — Five looks</span>
            </p>
            <h2 className="mt-2.5 overflow-hidden font-display text-[clamp(30px,3.6vw,54px)] uppercase leading-[0.95] tracking-[0.02em] text-cream">
              <span data-lineup-in className="block">
                Record 03 <span className="text-tan">·</span> Available now
              </span>
            </h2>
            {media.lineup && (
              <p className="mt-3 overflow-hidden font-mono text-[10px] uppercase tracking-[0.28em] text-tan">
                <span data-lineup-in className="block">{lr?.touch ? "Tap a look" : "Hover a look"}</span>
              </p>
            )}
          </div>
          {/* numbers under the drawn line (a real lineup.jpg has its own composition) */}
          {!media.lineup &&
            looks.map((l) => (
              <span key={l.model} data-slot className="absolute left-0 top-0 -translate-x-1/2 font-mono text-[10px] tracking-[0.24em] text-cream/70 md:text-[11px]">
                {pad(l.model)}
              </span>
            ))}
          <div className="absolute inset-x-0 bottom-7 flex flex-col items-center gap-4 md:bottom-6 md:flex-row md:justify-center md:gap-8">
            <p className="overflow-hidden font-serif text-[clamp(20px,2vw,28px)] italic text-cream-2">
              <span data-lineup-in className="block">Only cotton allowed.</span>
            </p>
            <span data-lineup-in className="block">
              <Button href="/drop">Shop the lineup</Button>
            </span>
          </div>
          {media.lineup && <Lineup rect={lr?.rect ?? null} touch={!!lr?.touch} pieces={pieces} onFocus={(i) => focusRef.current(i)} />}
        </div>
      </div>
    </section>
  );
}
