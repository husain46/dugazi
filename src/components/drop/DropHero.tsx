"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import Grain from "@/components/Grain";
import Button from "@/components/ui/Button";
import { DZ_PATHS, DZ_STROKE } from "@/components/ui/Logo";
import { DROP } from "@/data/drop";
import { onIntroDone } from "@/lib/intro";
import { reducedMotion } from "@/lib/motion";

const UNITS = ["Days", "Hrs", "Min", "Sec"] as const;

/** Days / hours / minutes / seconds to the drop, or null (no date set, or already live). Client only. */
function useCountdown(date: string | null) {
  const [left, setLeft] = useState<number[] | null>(null);
  useEffect(() => {
    if (!date) return;
    const at = new Date(date).getTime();
    const tick = () => {
      const s = Math.max(0, Math.floor((at - Date.now()) / 1000));
      setLeft(s ? [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60] : null);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [date]);
  return left;
}

/**
 * /drop hero: a stitched DZ mark behind giant RECORD 03 (one light sweep), DROPPING SOON and the countdown. The
 * countdown reads DATE TBC until DROP.date is set in src/data/drop.ts; nothing is invented.
 */
export default function DropHero({ count }: { count: number }) {
  const root = useRef<HTMLElement>(null);
  const left = useCountdown(DROP.date);

  useEffect(() => {
    const el = root.current!;
    if (reducedMotion()) {
      el.setAttribute("data-title", "");
      return;
    }
    const q = gsap.utils.selector(el);
    return onIntroDone(() => {
      gsap
        .timeline({ delay: 0.15 })
        .set(q("[data-hero-in]"), { visibility: "visible" })
        .fromTo(q("[data-stitch]"), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 2.4, ease: "power2.inOut", stagger: 0.25 }, 0)
        .fromTo(q("[data-word]"), { yPercent: 105 }, { yPercent: 0, duration: 1.2, stagger: 0.08, ease: "expo.out" }, 0.25)
        .fromTo(q("[data-fade]"), { autoAlpha: 0, y: 14, filter: "blur(8px)" }, { autoAlpha: 1, y: 0, filter: "blur(0px)", duration: 1, stagger: 0.08, ease: "power3.out" }, 0.7)
        .call(() => el.setAttribute("data-title", ""), [], 0.9);
    });
  }, []);

  const cell = (v: number | null, u: string) => (
    <div key={u} className="glass flex w-[clamp(64px,8vw,104px)] flex-col items-center py-3 md:py-4">
      <span className="font-display text-[clamp(30px,3.6vw,52px)] leading-none tabular-nums">{v === null ? "--" : String(v).padStart(2, "0")}</span>
      <span className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.24em] text-cream/55 md:text-[10px]">{u}</span>
    </div>
  );

  return (
    <section ref={root} aria-labelledby="drop-title" className="film relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-wine px-5 pb-16 pt-28 text-center text-cream">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(55%_50%_at_50%_0%,#9b0a2d_0%,transparent_75%),radial-gradient(80%_60%_at_50%_100%,var(--color-nero)_0%,transparent_70%)]" />
      {/* the mark, stitched in cream thread, huge and faint behind */}
      <svg data-hero-in viewBox="14 14 74 74" aria-hidden className="absolute left-1/2 top-1/2 size-[min(120vw,96svh)] -translate-x-1/2 -translate-y-1/2 opacity-[0.12]">
        <g fill="none" stroke="#fff3d6" strokeWidth={DZ_STROKE * 0.32} strokeLinecap="round">
          {DZ_PATHS.map((d) => (
            <path key={d} d={d} pathLength={1} strokeDasharray="1 2" data-stitch />
          ))}
        </g>
      </svg>

      <p data-fade data-hero-in className="relative font-mono text-[11px] uppercase tracking-[0.32em] text-cream/75">
        DUGAZI · {DROP.season}
      </p>
      <h1 id="drop-title" className="film-title relative mt-4 font-display text-[clamp(96px,21vw,340px)] uppercase leading-[0.8] tracking-[-0.01em]">
        <span className="block overflow-hidden pb-[0.04em]">
          <span data-word data-hero-in className="inline-block">
            Record
          </span>{" "}
          <span data-word data-hero-in className="inline-block">
            03
          </span>
        </span>
        <span aria-hidden className="film-sweep absolute inset-0">
          Record 03
        </span>
      </h1>
      <p data-fade data-hero-in className="relative mt-6 font-mono text-[12px] uppercase tracking-[0.36em] md:text-[13px]">
        Dropping soon
      </p>

      {/* countdown: DATE TBC until a real date is set */}
      <div data-fade data-hero-in className="relative mt-8 flex flex-col items-center gap-4">
        <div className="flex gap-2 md:gap-3" aria-hidden={!left}>
          {UNITS.map((u, i) => cell(left ? left[i] : null, u))}
        </div>
        {DROP.date ? (
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-tan" role="timer" aria-live="off">
            {left ? "Until the drop" : "Live now"}
          </p>
        ) : (
          <p className="rounded-full border border-tan/50 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.26em] text-tan md:text-[11px]">Date TBC</p>
        )}
      </div>

      <p data-fade data-hero-in className="relative mt-8 max-w-[34ch] font-serif text-[clamp(20px,2vw,28px)] italic leading-snug text-cream/90">
        Five looks. {count} pieces. Only cotton allowed.
      </p>
      <div data-fade data-hero-in className="relative mt-8 flex flex-col gap-3 sm:flex-row">
        <Button href="#lineup">See the lineup</Button>
        <Button href="#dz-circle" variant="ghost">
          Get the drop first
        </Button>
      </div>
      <Grain absolute opacity={0.07} />
    </section>
  );
}
