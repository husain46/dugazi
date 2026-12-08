"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Button from "@/components/ui/Button";
import Grain from "@/components/Grain";
import SlashLabel from "@/components/ui/SlashLabel";
import { formatPrice, getProduct, looks } from "@/data/products";
import { reducedMotion } from "@/lib/motion";
import type { FigureLook } from "./figure";
import { createRenderer, EXIT, LINEUP_AT, lookAt, SEG, TOTAL, type Layout } from "./scene";

gsap.registerPlugin(ScrollTrigger);

/** frames.json written by scripts/frames.mjs (counts per model number). */
export type WalkupMedia = {
  clips: Record<string, { desktop: number; mobile: number }>;
  lineup: { desktop: string; mobile: string } | null;
};

// How each placeholder figure is dressed (colours sampled from the real product photos).
const FIGS: FigureLook[] = [
  { top: { kind: "polo", colour: "#4f9e6a", stripes: ["#4f9e6a", "#3d6cc4"], collar: "#efe4c9" }, bottom: { kind: "jogger", colour: "#1a191b" } },
  { top: { kind: "oversized", colour: "#1c1b1e" }, bottom: { kind: "jogger", colour: "#d6ad80", panel: "#c49a6c" } },
  { top: { kind: "oversized", colour: "#d9c7a6" }, bottom: { kind: "jogger", colour: "#8f8c88", melange: true } },
  { top: { kind: "polo", colour: "#c2b3a2" }, bottom: { kind: "pants", colour: "#1f2b45" } },
  { top: { kind: "polo", colour: "#1c2036" }, bottom: { kind: "jogger", colour: "#8f8c88", melange: true } },
];
const LINES = ["Born on the court.", "Only cotton allowed.", "Gets softer every wash.", "Honestly made.", "Made in India."];
const pad = (n: number) => String(n).padStart(2, "0");

const pieces = looks.map((l, i) =>
  [l.top, l.bottom].map((item, j) => ({ ...item, product: getProduct(item.slug)!, swatch: j ? FIGS[i].bottom.colour : FIGS[i].top.colour })),
);

/** Product photo, or a grained colour swatch when the photo doesn't exist yet. */
function Thumb({ src, swatch, alt, className }: { src: string | null; swatch: string; alt: string; className: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-[10px] ${className}`} style={{ background: swatch }}>
      {src ? (
        <Image src={src} alt={alt} fill sizes="80px" className="object-cover" />
      ) : (
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(90%_70%_at_30%_20%,rgb(255_243_214/0.22),transparent_60%)]" />
      )}
      <span aria-hidden className="absolute inset-0 rounded-[10px] ring-1 ring-inset ring-cream/15" />
    </span>
  );
}

/**
 * Scene 4: the walk-up. Pinned; scroll walks each model from the back of the studio to camera, he poses,
 * steps aside in a cotton dissolve, the next walks up. Ends with all five in one line on a reflective floor.
 * Real clips (walkup/model-N.mp4 → frames) replace the drawn figures per look; lineup.jpg replaces the drawn line.
 */
export default function Walkup({ media, photos }: { media: WalkupMedia; photos: { top: string | null; bottom: string | null }[] }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current!;
    const cv = canvas.current!;
    const q = gsap.utils.selector(el);
    const still = reducedMotion();
    const mobile = window.innerWidth < 768;

    // ---- frames (progressive: every 8th frame first, then fill in) ----
    const sets: { imgs: (HTMLImageElement | undefined)[]; n: number; base: string }[] = [0, 1, 2, 3, 4].map((i) => {
      const c = media.clips[i + 1];
      const n = c ? (mobile ? c.mobile : c.desktop) : 0;
      return { imgs: new Array(n), n, base: `/assets/walkup/model-${i + 1}${mobile ? "/m" : ""}` };
    });
    const hasClip = (i: number) => sets[i].n > 0;
    let lineupImg: HTMLImageElement | undefined;
    const src = {
      looks: FIGS,
      frame: (look: number, f: number) => {
        const { imgs, n } = sets[look];
        const i = Math.round(f * (n - 1));
        for (let d = 0; d < n; d++) {
          const img = imgs[i - d] ?? imgs[i + d];
          if (img) return img;
        }
      },
      lineup: () => lineupImg,
    };

    const r = createRenderer(cv, src);
    let L: Layout;
    let t = still ? TOTAL : 0;
    let raf = 0;
    const draw = () => {
      raf = 0;
      r.draw(t, hasClip);
    };
    const queue = () => void (raf ||= requestAnimationFrame(draw));

    const loadSet = async (s: (typeof sets)[number]) => {
      const order: number[] = [];
      for (const step of [8, 4, 2, 1]) for (let i = 0; i < s.n; i += step) if (!order.includes(i)) order.push(i);
      let k = 0;
      const worker = async () => {
        while (k < order.length) {
          const i = order[k++];
          const img = new window.Image();
          img.src = `${s.base}/frame_${String(i + 1).padStart(3, "0")}.webp`;
          try {
            await img.decode();
            s.imgs[i] = img;
            queue();
          } catch {}
        }
      };
      await Promise.all([worker(), worker(), worker()]);
    };
    let loading = false;
    const io = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting || loading) return;
        loading = true;
        io.disconnect();
        if (media.lineup) {
          const img = new window.Image();
          img.src = mobile ? media.lineup.mobile : media.lineup.desktop;
          img.decode().then(() => ((lineupImg = img), queue()), () => {});
        }
        for (const s of sets) if (s.n) await loadSet(s); // one clip at a time, in walk order
      },
      { rootMargin: "150% 0px" },
    );
    io.observe(el);

    // ---- layout ----
    const place = () => {
      const st = stage.current!;
      L = r.resize(st.clientWidth, st.clientHeight);
      q("[data-slot]").forEach((n, k) => Object.assign(n.style, { left: `${L.slots[k]}px`, top: `${L.lineFeet + (L.mobile ? 14 : 22)}px` }));
      q("[data-line-title]")[0].style.bottom = `${L.h - L.lineFeet + L.lineH * 1.03 + (L.mobile ? 22 : 36)}px`;
      queue();
    };
    place();
    const ro = new ResizeObserver(() => {
      const m = window.innerWidth < 768;
      if (m !== mobile) return location.reload(); // switch frame sets (rare: rotate / resize across the breakpoint)
      place();
    });
    ro.observe(stage.current!);

    if (still) {
      gsap.set(q("[data-lineup]"), { autoAlpha: 1 });
      gsap.set(q("[data-hint], [data-hud]"), { autoAlpha: 0 });
      return () => {
        io.disconnect();
        ro.disconnect();
        cancelAnimationFrame(raf);
      };
    }

    // ---- timeline (units = seconds) ----
    const ctx = gsap.context(() => {
      const count = q("[data-count]")[0];
      const bars = q("[data-bar]");
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        onUpdate() {
          t = tl.time();
          const i = lookAt(t);
          if (count.textContent !== pad(i + 1)) count.textContent = pad(i + 1);
          bars.forEach((b, k) => gsap.set(b, { scaleX: Math.min(1, Math.max(0, (t - k * SEG) / SEG)) }));
          queue();
        },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: () => `+=${TOTAL * window.innerHeight * (mobile ? 0.42 : 0.7)}`,
          pin: stage.current,
          scrub: mobile ? 0.5 : 0.8,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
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
        .from(q("[data-slot]"), { autoAlpha: 0, duration: 0.25, stagger: 0.05 }, LINEUP_AT + 0.6)
        .to(q("[data-hint]"), { autoAlpha: 0, duration: 0.2 }, 0.15)
        .set({}, {}, TOTAL);
    }, el);

    return () => {
      ctx.revert();
      io.disconnect();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [media]);

  return (
    <section ref={root} id="walkup" aria-label="The walk-up — Record 03 lineup" className="relative bg-nero">
      <div ref={stage} className="relative h-svh overflow-hidden">
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />
        <Grain absolute opacity={0.07} />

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
              <div className="absolute left-5 top-[19%] md:left-10 md:top-[30%] lg:left-[max(40px,calc(50vw-660px))]">
                <p data-in className="font-mono text-[11px] uppercase tracking-[0.3em] text-tan">Look</p>
                <p data-in className="font-display text-[clamp(64px,10vw,168px)] uppercase leading-[0.82] text-cream">{pad(i + 1)}</p>
                <p data-in className="mt-3 max-w-[11ch] font-serif text-[clamp(22px,2.4vw,36px)] italic leading-[1.05] text-cream-2 max-md:hidden">
                  {LINES[i]}
                </p>
              </div>

              {/* right (desktop) / bottom (mobile): the pieces */}
              <div className="pointer-events-auto absolute inset-x-3 bottom-3 md:inset-x-auto md:bottom-auto md:right-10 md:top-[30%] md:w-[320px] lg:right-[max(40px,calc(50vw-660px))]">
                <div data-in className="glass p-3 shadow-[0_30px_80px_-40px_rgb(0_0_0/0.7)] md:p-4">
                  <p className="mb-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.22em] text-cream-2/80 md:mb-3">
                    <span>Look {pad(i + 1)}</span>
                    <span className="text-tan">{l.top.slug.includes("polo") ? "Polo" : "Tee"} + {pieces[i][1].product.category}</span>
                  </p>
                  <ul className="grid grid-cols-2 gap-2 md:grid-cols-1 md:gap-3">
                    {pieces[i].map((p, j) => (
                      <li key={p.slug} className="flex items-center gap-2.5 md:gap-3">
                        <Thumb
                          src={j ? photos[i].bottom : photos[i].top}
                          swatch={p.swatch}
                          alt={`${p.product.name}, ${p.colour}`}
                          className="h-[52px] w-[42px] md:h-[76px] md:w-[61px]"
                        />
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
          <div data-line-title className="absolute inset-x-0 text-center">
            <p className="overflow-hidden font-mono text-[11px] uppercase tracking-[0.3em] text-cream-2/80">
              <span data-lineup-in className="block">DUGAZI — Five looks</span>
            </p>
            <h2 className="mt-3 overflow-hidden font-mono text-[15px] uppercase tracking-[0.32em] text-cream md:text-[18px]">
              <span data-lineup-in className="block">
                Record 03 <span className="text-tan">·</span> Available now
              </span>
            </h2>
          </div>
          {/* numbers under the drawn line (a real lineup.jpg has its own composition) */}
          {!media.lineup && looks.map((l) => (
            <span
              key={l.model}
              data-slot
              className="absolute left-0 top-0 -translate-x-1/2 font-mono text-[10px] tracking-[0.24em] text-cream/70 md:text-[11px]"
            >
              {pad(l.model)}
            </span>
          ))}
          <div className="absolute inset-x-0 bottom-7 flex flex-col items-center gap-4 md:bottom-10">
            <p className="overflow-hidden font-serif text-[clamp(20px,2vw,28px)] italic text-wine">
              <span data-lineup-in className="block">Only cotton allowed.</span>
            </p>
            <span data-lineup-in className="block">
              <Button href="/drop">Shop the lineup</Button>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
