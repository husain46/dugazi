"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Grain from "@/components/Grain";
import { reducedMotion } from "@/lib/motion";
import { BIRD_EYES, BIRD_H, BIRD_W, birdPath } from "./bird";
import { near } from "@/lib/near";

gsap.registerPlugin(ScrollTrigger);

const D = birdPath();

/**
 * About 4: the Gandaberunda draws itself in one continuous cream line as you scroll (sticky), a needle point leading
 * it over a faint tan guide; the eyes go in last, then the line. Reduced motion: the finished bird.
 */
export default function Gandaberunda() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => near(root.current, () => {
    const el = root.current!;
    const line = el.querySelector<SVGPathElement>("[data-bird]")!;
    const tip = el.querySelector<SVGCircleElement>("[data-tip]")!;
    const eyes = el.querySelector<SVGGElement>("[data-eyes]")!;
    const copy = el.querySelector<HTMLElement>("[data-copy]")!;
    const len = line.getTotalLength();
    const apply = (p: number) => {
      const k = Math.min(1, p / 0.8);
      line.setAttribute("stroke-dashoffset", (1 - k).toFixed(4));
      const pt = line.getPointAtLength(k * len);
      tip.setAttribute("cx", pt.x.toFixed(2));
      tip.setAttribute("cy", pt.y.toFixed(2));
      tip.style.opacity = k > 0 && k < 1 ? "1" : "0";
      eyes.style.opacity = String(Math.min(1, Math.max(0, (p - 0.78) / 0.06)));
      copy.toggleAttribute("data-on", p > 0.82);
    };
    if (reducedMotion()) return apply(1);
    apply(0);
    const st = ScrollTrigger.create({ trigger: el, start: "top top", end: "bottom bottom", scrub: true, onUpdate: (s) => apply(s.progress) });
    return () => st.kill();
  }), []);

  return (
    <section ref={root} aria-labelledby="bird-title" className="relative h-[240svh] bg-wine text-cream motion-reduce:h-auto max-md:h-[200svh]">
      <div className="sticky top-0 flex h-svh flex-col items-center justify-center overflow-hidden px-5 motion-reduce:relative motion-reduce:py-24">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_45%,#6d0a1f_0%,var(--color-wine)_60%,var(--color-nero)_100%)]" />
        <p className="relative font-mono text-[11px] uppercase tracking-[0.3em] text-cream/60">04 — The Gandaberunda</p>

        <svg viewBox={`0 0 ${BIRD_W} ${BIRD_H}`} aria-hidden className="relative mt-5 h-[min(58svh,96vw)] w-auto overflow-visible">
          <path d={D} fill="none" stroke="#bda477" strokeOpacity="0.16" strokeWidth="1.2" strokeDasharray="3 5" />
          <path data-bird d={D} pathLength={1} strokeDasharray="1 2" strokeDashoffset="1" fill="none" stroke="#fff3d6" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
          <g data-eyes fill="none" stroke="#fff3d6" strokeWidth="2.2" style={{ opacity: 0 }}>
            {BIRD_EYES.map(([x, y]) => (
              <circle key={x} cx={x} cy={y} r="3.6" />
            ))}
          </g>
          <circle data-tip r="4" fill="#fff8e6" className="drop-shadow-[0_0_6px_rgb(255_243_214/0.9)]" style={{ opacity: 0 }} />
        </svg>

        <div data-copy className="film-line relative mt-8 text-center">
          <h2 id="bird-title" className="font-serif text-[clamp(28px,3.8vw,58px)] italic leading-[1.05]">
            A bird that never forgets where it came from.
          </h2>
          <p className="mt-4 font-mono text-[10px] uppercase tracking-[0.28em] text-tan md:text-[11px]">Two heads. One line. Our symbol.</p>
        </div>
        <Grain absolute opacity={0.07} />
      </div>
    </section>
  );
}
