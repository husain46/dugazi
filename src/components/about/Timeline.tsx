"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Grain from "@/components/Grain";
import { near } from "@/lib/near";

gsap.registerPlugin(ScrollTrigger);

/** Only what DUGAZI has said: no invented dates for the drops. */
const STEPS = [
  { key: "2005", title: "The vision", line: "Honestly made things are worth owning." },
  { key: "2025", title: "DUGAZI is born in Mumbai", line: "Only cotton allowed." },
  { key: "Drop 01", title: "The first drop", line: "Where the rail began." },
  { key: "Record 02", title: "Born on the court", line: "The second record." },
  { key: "SS '26", title: "Summer cotton", line: "Light tees for the heat." },
  { key: "Record 03", title: "Coming soon", line: "Date TBC.", href: "/drop" },
];

/**
 * About 5: the timeline. Desktop: sticky, vertical scroll slides the row of glass cards sideways while a cream thread
 * runs along under them. Phones (and reduced motion): a native swipe row with snap.
 */
export default function Timeline() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => near(root.current, () => {
    const el = root.current!;
    const track = el.querySelector<HTMLElement>("[data-track]")!;
    const thread = el.querySelector<HTMLElement>("[data-thread]")!;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      // the section is as tall as the sideways distance, so one px down = one px across
      const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
      const size = () => (el.style.height = `${dist() + window.innerHeight}px`);
      size();
      const tween = gsap.to(track, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: true, invalidateOnRefresh: true, onRefreshInit: size },
      });
      const line = gsap.fromTo(thread, { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: true } });
      return () => {
        tween.kill();
        line.kill();
        el.style.height = "";
      };
    });
    return () => mm.revert();
  }), []);

  return (
    <section ref={root} aria-labelledby="timeline-title" className="relative bg-nero text-cream">
      <div className="relative flex flex-col justify-center overflow-hidden py-20 md:sticky md:top-0 md:h-svh md:py-0">
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_60%_at_30%_40%,rgb(128_0_32/0.55),transparent_70%),radial-gradient(50%_50%_at_90%_90%,rgb(75_10_20/0.9),transparent_70%)]" />
        <div className="relative px-5 md:px-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-cream/60">05 — The record</p>
          <h2 id="timeline-title" className="mt-3 font-display text-[clamp(52px,8vw,128px)] uppercase leading-[0.88]">
            So far.
          </h2>
        </div>

        <div className="relative mt-10 md:mt-14">
          {/* the thread under the cards (desktop: drawn by scroll) */}
          <span aria-hidden className="absolute inset-x-0 top-[calc(50%+0.5px)] h-px bg-tan/25 max-md:hidden" />
          <span data-thread aria-hidden className="absolute inset-x-0 top-1/2 h-[2px] origin-left bg-cream/80 max-md:hidden" />
          <ol
            data-track
            data-lenis-prevent-touch
            className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] md:w-max md:gap-8 md:overflow-visible md:px-10 md:pb-0 motion-reduce:md:w-auto motion-reduce:md:overflow-x-auto [&::-webkit-scrollbar]:hidden"
          >
            {STEPS.map((s, i) => {
              const body = (
                <>
                  <span className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.24em] text-tan">
                    <span>{String(i + 1).padStart(2, "0")}</span>
                    {s.href && <span className="text-cream/80">See the drop →</span>}
                  </span>
                  <span className="mt-auto block pt-14 font-display text-[clamp(56px,6.2vw,104px)] uppercase leading-[0.86]">{s.key}</span>
                  <span className="mt-4 block text-[13px] font-semibold uppercase tracking-[0.14em] text-cream">{s.title}</span>
                  <span className="mt-2 block font-serif text-[19px] italic leading-snug text-cream-2/85 md:text-[22px]">{s.line}</span>
                </>
              );
              const cls = `glass relative flex h-[min(420px,52svh)] w-[78vw] shrink-0 snap-center flex-col p-5 md:w-[min(30vw,420px)] md:p-7 ${
                s.href ? "bg-burgundy/40! ring-1 ring-cream/25 transition-transform duration-300 hover:-translate-y-1.5" : ""
              }`;
              return (
                <li key={s.key} className="shrink-0">
                  {s.href ? (
                    <Link href={s.href} className={cls}>
                      {body}
                    </Link>
                  ) : (
                    <div className={cls}>{body}</div>
                  )}
                </li>
              );
            })}
            <li aria-hidden className="w-[6vw] shrink-0 md:w-[20vw]" />
          </ol>
        </div>
        <p className="relative mt-6 px-5 font-mono text-[10px] uppercase tracking-[0.24em] text-cream/45 md:hidden">Swipe →</p>
        <Grain absolute opacity={0.07} />
      </div>
    </section>
  );
}
