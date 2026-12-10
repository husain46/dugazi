"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Grain from "@/components/Grain";
import { DZ_PATHS } from "@/components/ui/Logo";
import { reducedMotion } from "@/lib/motion";
import { near } from "@/lib/near";

gsap.registerPlugin(ScrollTrigger);

/** The mark's three strokes in drawing order: D, Z, bar. */
const STROKES = DZ_PATHS.flatMap((d) => d.split(/(?=M)/));
/** The loose end: off the bar's right end, falling out of frame. */
const TAIL = "M76.7 49.2C86 49.6 92 56 89 64S76 76 82 86S98 96 93 108S84 122 90 134";
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const span = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

/**
 * About 3: steel becomes thread. Pinned (sticky); scroll runs it. The DZ mark starts as brushed stainless steel (a glint
 * runs across it), then each stroke turns into a cream thread from its start (a hot point marks the change), and a
 * loose end unravels out of the bar. The room goes from steel-dark to burgundy. Reduced motion: the thread mark.
 */
export default function SteelThread() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => near(root.current, () => {
    const el = root.current!;
    const q = <T extends Element>(s: string) => [...el.querySelectorAll<T>(s)];
    const steel = STROKES.map((_, i) => q<SVGPathElement>(`[data-steel="${i}"]`));
    const thread = STROKES.map((_, i) => q<SVGPathElement>(`[data-thread="${i}"]`));
    const tail = q<SVGPathElement>("[data-tail]");
    const dot = el.querySelector<SVGGElement>("[data-dot]")!;
    const glint = el.querySelector<SVGLinearGradientElement>("#steel-glint")!;
    const room = el.querySelector<HTMLElement>("[data-room]")!;
    const lines = q<HTMLElement>("[data-line]");
    const lens = thread.map((p) => p[0].getTotalLength());
    const total = lens.reduce((a, b) => a + b, 0);
    // only touch the SVG when a value really changes (a full SVG repaint per frame is the cost here)
    const last = new Map<Element, string>();
    const set = (n: Element, attr: string, v: string) => {
      if (last.get(n) === attr + v) return;
      last.set(n, attr + v);
      n.setAttribute(attr, v);
    };
    const dash = (ps: SVGPathElement[], off: number) => ps.forEach((p) => set(p, "stroke-dashoffset", off.toFixed(4)));

    const apply = (p: number) => {
      set(glint, "gradientTransform", `translate(${(-70 + 170 * span(p, 0, 0.2)).toFixed(1)} 0)`);
      // the change runs along the mark at an even speed: D, then Z, then the bar
      const along = span(p, 0.18, 0.78) * total;
      let acc = 0;
      let hot: DOMPoint | null = null;
      STROKES.forEach((_, i) => {
        const k = clamp((along - acc) / lens[i]);
        dash(steel[i], -k); // steel disappears from the start…
        dash(thread[i], 1 - k); // …and thread takes its place
        // fully gone / not started: hidden outright (a zero-length dash still paints a hairline at the end)
        steel[i].forEach((n) => set(n, "visibility", k >= 1 ? "hidden" : "visible"));
        thread[i].forEach((n) => set(n, "visibility", k <= 0 ? "hidden" : "visible"));
        if (k > 0 && k < 1) hot = thread[i][0].getPointAtLength(k * lens[i]);
        acc += lens[i];
      });
      dash(tail, 1 - span(p, 0.8, 0.97));
      tail.forEach((n) => set(n, "visibility", p <= 0.8 ? "hidden" : "visible"));
      const h = hot as DOMPoint | null;
      set(dot, "opacity", h ? "1" : "0");
      if (h) set(dot, "transform", `translate(${h.x.toFixed(2)} ${h.y.toFixed(2)})`);
      room.style.opacity = span(p, 0.25, 0.85).toFixed(3);
      lines[0].toggleAttribute("data-on", p < 0.45);
      lines[1].toggleAttribute("data-on", p > 0.62);
    };

    if (reducedMotion()) {
      apply(1);
      lines[0].setAttribute("data-on", "");
      return;
    }
    apply(0);
    const st = ScrollTrigger.create({ trigger: el, start: "top top", end: "bottom bottom", scrub: true, onUpdate: (s) => apply(s.progress) });
    return () => st.kill();
  }), []);

  return (
    <section ref={root} aria-labelledby="steel-title" className="relative h-[260svh] bg-nero text-cream motion-reduce:h-auto max-md:h-[210svh]">
      <div className="sticky top-0 flex h-svh flex-col items-center justify-center overflow-hidden px-5 motion-reduce:relative">
        <div aria-hidden className="steel-wall absolute inset-0" />
        <div data-room aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_55%_at_50%_45%,#8f0f2c_0%,var(--color-burgundy)_40%,var(--color-wine)_100%)] opacity-0" />
        <h2 id="steel-title" className="sr-only">
          Steel from the workshop. Thread from the studio.
        </h2>
        <p className="relative font-mono text-[11px] uppercase tracking-[0.3em] text-cream/60">03 — The mark</p>

        <svg viewBox="14 14 74 74" aria-hidden className="relative mt-6 size-[min(74vw,54svh)] overflow-visible">
          <defs>
            {/* brushed stainless: banded, with a moving glint */}
            <linearGradient id="steel-body" gradientUnits="userSpaceOnUse" x1="20" y1="20" x2="34" y2="84">
              <stop offset="0" stopColor="#f2f4f6" />
              <stop offset="0.22" stopColor="#8d939a" />
              <stop offset="0.45" stopColor="#d8dce0" />
              <stop offset="0.6" stopColor="#5d6268" />
              <stop offset="0.8" stopColor="#c3c8cd" />
              <stop offset="1" stopColor="#6f747a" />
            </linearGradient>
            <linearGradient id="steel-glint" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="30" y2="12">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.95" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="steel-hot">
              <stop offset="0" stopColor="#fff8e6" />
              <stop offset="0.35" stopColor="#fff3d6" stopOpacity="0.7" />
              <stop offset="1" stopColor="#fff3d6" stopOpacity="0" />
            </radialGradient>
          </defs>
          <g fill="none" strokeLinejoin="miter">
            {STROKES.map((d, i) => (
              <g key={i}>
                <path data-steel={i} d={d} pathLength={1} strokeDasharray="1 2" stroke="#141518" strokeWidth="8" transform="translate(0.35 0.6)" />
                <path data-steel={i} d={d} pathLength={1} strokeDasharray="1 2" stroke="url(#steel-body)" strokeWidth="7.4" />
                <path data-steel={i} d={d} pathLength={1} strokeDasharray="1 2" stroke="url(#steel-glint)" strokeWidth="7.4" />
                <path data-steel={i} d={d} pathLength={1} strokeDasharray="1 2" stroke="#fff" strokeOpacity="0.55" strokeWidth="0.6" transform="translate(-0.7 -0.7)" />
              </g>
            ))}
            {STROKES.map((d, i) => (
              <g key={i}>
                <path data-thread={i} d={d} pathLength={1} strokeDasharray="1 2" strokeDashoffset="1" stroke="#bda477" strokeOpacity="0.45" strokeWidth="2.6" />
                <path data-thread={i} d={d} pathLength={1} strokeDasharray="1 2" strokeDashoffset="1" stroke="#fff3d6" strokeWidth="1.7" strokeLinecap="round" />
              </g>
            ))}
            <path data-tail d={TAIL} pathLength={1} strokeDasharray="1 2" strokeDashoffset="1" stroke="#fff3d6" strokeWidth="1.5" strokeLinecap="round" />
          </g>
          <g data-dot opacity="0">
            <circle r="7" fill="url(#steel-hot)" />
            <circle r="1.3" fill="#fff8e6" />
          </g>
        </svg>

        <div className="relative mt-8 grid h-[2.4em] w-full place-items-center motion-reduce:h-auto motion-reduce:gap-3 text-center font-serif text-[clamp(28px,3.6vw,54px)] italic leading-none">
          <p data-line className="film-line col-start-1 row-start-1 motion-reduce:row-start-auto">
            Steel from the workshop.
          </p>
          <p data-line className="film-line col-start-1 row-start-1 motion-reduce:row-start-auto">
            Thread from the studio.
          </p>
        </div>
        <Grain absolute opacity={0.07} />
      </div>
    </section>
  );
}
