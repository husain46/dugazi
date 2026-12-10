"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Grain from "@/components/Grain";
import { lenis } from "@/components/SmoothScroll";
import { DZ_PATHS, DZ_STROKE } from "@/components/ui/Logo";
import { finishIntro, SEEN } from "@/lib/intro";

const DIGITS = "0123456789".split("");

const curtain =
  "bg-[repeating-linear-gradient(90deg,rgb(0_0_0/0)_0px,rgb(0_0_0/0.14)_46px,rgb(255_255_255/0.03)_70px,rgb(0_0_0/0)_92px),radial-gradient(120%_90%_at_50%_30%,#8a1428_0%,var(--color-burgundy)_45%,var(--color-wine)_100%)]";

/**
 * First visit per session: a cream thread stitches the DZ mark while a counter runs 000→100,
 * then the burgundy curtains split. Server-rendered so it covers the page before JS loads.
 */
export default function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const html = document.documentElement;
    if (html.classList.contains("intro-seen")) {
      finishIntro(); // already hidden by CSS
      return;
    }

    lenis?.stop();
    const q = gsap.utils.selector(el);
    const paths = q<SVGPathElement>("[data-thread]");
    const lengths = paths.map((p) => p.getTotalLength());
    const total = lengths.reduce((a, b) => a + b, 0);
    // needle positions sampled once (getPointAtLength every frame was the preloader's main cost on phones)
    const STEP = 0.75;
    const track = paths.map((p, i) => Array.from({ length: Math.ceil(lengths[i] / STEP) + 1 }, (_, k) => p.getPointAtLength(Math.min(k * STEP, lengths[i]))));
    const needle = q("[data-needle]")[0];
    const digits = q("[data-digit]");
    const bar = q("[data-bar]")[0];
    paths.forEach((p, i) => gsap.set(p, { strokeDasharray: lengths[i], strokeDashoffset: lengths[i] }));

    // thread: one progress value drives both strokes and the needle in sequence
    const state = { p: 0 };
    const draw = () => {
      let along = state.p * total;
      paths.forEach((path, i) => {
        const len = Math.min(Math.max(along, 0), lengths[i]);
        path.style.strokeDashoffset = String(lengths[i] - len);
        if (along > 0 && along <= lengths[i]) {
          const pt = track[i][Math.round(len / STEP)];
          needle.setAttribute("cx", pt.x.toFixed(2));
          needle.setAttribute("cy", pt.y.toFixed(2));
        }
        along -= lengths[i];
      });
      // odometer: each digit column is a 0–9 strip moved by transform, so the text never changes (no relayout,
      // no new LCP candidate, no width jitter: Anton has no tabular figures)
      const n = String(Math.round(state.p * 100)).padStart(3, "0");
      digits.forEach((d, i) => (d.style.transform = `translateY(${-Number(n[i]) * 10}%)`));
      gsap.set(bar, { scaleX: state.p });
    };

    const ready = Promise.all([
      document.fonts.ready,
      document.readyState === "complete" ? null : new Promise((r) => window.addEventListener("load", r, { once: true })),
    ]);

    const width = html.clientWidth;
    const ctx = gsap.context(() => {}, el);
    let cancelled = false;
    const intro = ctx.add(() => gsap
      .timeline()
      .from(q("[data-stitch]"), { autoAlpha: 0, duration: 0.6 })
      .from(q("[data-rise]"), { yPercent: 110, duration: 0.9, stagger: 0.06, ease: "expo.out" }, 0)
      .to(state, { p: 1, duration: 2.4, ease: "power2.inOut", onUpdate: draw }, 0.15)) as gsap.core.Timeline;

    Promise.all([intro.then(), ready]).then(() => {
      if (cancelled) return;
      ctx.add(() => gsap
        .timeline({
          onComplete: () => {
            sessionStorage.setItem(SEEN, "1");
            html.classList.add("intro-seen");
            lenis?.start();
            setGone(true);
            // a classic scrollbar just came back (desktop): the page got narrower. Phones skip this full re-measure.
            if (html.clientWidth !== width) ScrollTrigger.refresh();
          },
        })
        .to(needle, { autoAlpha: 0, duration: 0.2 })
        .to(q("[data-mark]"), { scale: 1.08, duration: 0.5, ease: "power2.out" }, 0)
        .to(q("[data-content]"), { autoAlpha: 0, y: -24, duration: 0.5, ease: "power2.in" }, 0.25)
        .fromTo(q("[data-seam]"), { scaleY: 0 }, { scaleY: 1, duration: 0.5, ease: "expo.inOut" }, 0.45)
        .to(q("[data-seam]"), { autoAlpha: 0, duration: 0.3 }, 0.95)
        .add(finishIntro, 1)
        .to(q("[data-left]"), { xPercent: -101, duration: 1.3, ease: "expo.inOut" }, 0.9)
        .to(q("[data-right]"), { xPercent: 101, duration: 1.3, ease: "expo.inOut" }, 0.9));
    });

    return () => {
      cancelled = true;
      ctx.revert();
    };
  }, []);

  if (gone) return null;

  return (
    <div ref={root} id="preloader" aria-hidden className="fixed inset-0 z-[100] overflow-hidden text-cream">
      <div data-left className={`absolute inset-y-0 left-0 w-1/2 shadow-[20px_0_60px_rgb(0_0_0/0.45)] ${curtain}`} />
      <div data-right className={`absolute inset-y-0 right-0 w-1/2 shadow-[-20px_0_60px_rgb(0_0_0/0.45)] ${curtain}`} />
      <div data-seam className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-cream/70 shadow-[0_0_24px_4px_rgb(255_243_214/0.35)]" style={{ transform: "scaleY(0)" }} />
      <Grain absolute opacity={0.08} />

      <div data-content className="absolute inset-0 flex flex-col justify-between px-6 pb-6 pt-7 md:px-10 md:pb-8 md:pt-9">
        <div className="flex justify-between font-mono text-[10px] uppercase tracking-[0.24em] text-cream-2 md:text-[11px]">
          <span className="overflow-hidden"><span data-rise className="block">Dugazi — Mumbai</span></span>
          <span className="overflow-hidden"><span data-rise className="block">Record 03</span></span>
        </div>

        <div className="flex flex-col items-center">
          <svg data-mark viewBox="0 0 100 100" className="size-28 overflow-visible md:size-36">
            <g data-stitch fill="none" stroke="var(--color-tan)" strokeWidth="1.2" strokeDasharray="2.5 3.5" strokeLinecap="round" opacity="0.6">
              {DZ_PATHS.map((d) => (
                <path key={d} d={d} />
              ))}
            </g>
            <g fill="none" stroke="var(--color-cream)" strokeWidth={DZ_STROKE}>
              {DZ_PATHS.map((d) => (
                <path key={d} d={d} data-thread />
              ))}
            </g>
            <circle data-needle r="2.6" cx="24" cy="78" fill="var(--color-cream)" className="drop-shadow-[0_0_6px_rgb(255_243_214/0.9)]" />
          </svg>
          <p className="mt-8 overflow-hidden font-serif text-xl italic text-cream-2 md:text-2xl">
            <span data-rise className="block">Only cotton allowed.</span>
          </p>
        </div>

        <div className="flex items-end justify-between gap-6">
          <div className="mb-2 w-[38%] max-w-[320px] md:mb-4">
            <p className="overflow-hidden font-mono text-[10px] uppercase tracking-[0.24em] text-tan md:text-[11px]">
              <span data-rise className="block">Stitching 100% combed cotton</span>
            </p>
            <div className="mt-3 h-px bg-cream/15">
              <div data-bar className="h-full origin-left scale-x-0 bg-cream" />
            </div>
          </div>
          <p className="overflow-hidden font-display text-[30vw] leading-[0.8] md:text-[17vw]">
            <span data-rise className="flex">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-[0.8em] w-[0.5em] overflow-hidden text-center">
                  <span data-digit className="block will-change-transform">
                    {DIGITS.map((d) => (
                      <span key={d} className="block h-[0.8em]">{d}</span>
                    ))}
                  </span>
                </span>
              ))}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}
