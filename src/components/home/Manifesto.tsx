"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Marquee from "@/components/ui/Marquee";
import { reducedMotion } from "@/lib/motion";
import { near } from "@/lib/near";

gsap.registerPlugin(ScrollTrigger);

const FACTS = ["100% combed cotton", "Preshrunk", "Made in India", "Gets softer every wash"];
const SMALL = ["Only cotton allowed", "No polyester", "Water-based inks", "Mumbai — Est. 2025"];

/** One masked headline line; its inner span rises on reveal. */
const Line = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <span className={`block overflow-hidden pb-[0.02em] pt-[0.06em] ${className}`}>
    <span data-line className="block origin-bottom-left">
      {children}
    </span>
  </span>
);

/** Scene 3: the manifesto on cream (line-by-line reveal, thread strikes "polyester"), then the velocity marquee. */
export default function Manifesto() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => near(root.current, () => {
    const el = root.current!;
    if (reducedMotion()) return;
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      const title = q("[data-title]")[0];
      gsap.from(q("[data-line]"), {
        yPercent: 115,
        rotate: 2.5,
        duration: 1.3,
        stagger: 0.12,
        ease: "expo.out",
        scrollTrigger: { trigger: title, start: "top 82%", once: true },
      });
      gsap.to(q(".strike-path"), {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: { trigger: title, start: "top 50%", end: "bottom 45%", scrub: true },
      });
      // the sheet's leading edge darkens the hero underneath as it slides over it
      gsap.fromTo(
        q("[data-edge]"),
        { opacity: 0 },
        { opacity: 1, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "top top", scrub: true } },
      );
      gsap.from(q("[data-fade]"), {
        y: 24,
        autoAlpha: 0,
        duration: 1,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: { trigger: q("[data-body]")[0], start: "top 88%", once: true },
      });
    }, el);
    return () => ctx.revert();
  }), []);

  return (
    <section ref={root} aria-labelledby="manifesto-title" className="relative z-10">
      <div
        data-edge
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-full h-[22svh] bg-[linear-gradient(to_top,rgb(30_4_9/0.8),rgb(30_4_9/0.3)_40%,rgb(30_4_9/0))] opacity-0"
      />
      <div data-theme="light" className="bg-cream text-burgundy">
        <div className="mx-auto max-w-[1400px] px-5 pb-16 pt-28 md:px-10 md:pb-24 md:pt-44">
          <div className="flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.24em] text-wine/70">
            <span>Manifesto</span>
            <span aria-hidden className="h-px flex-1 bg-tan/70" />
            <span>N° 01</span>
          </div>

          <h2
            id="manifesto-title"
            data-title
            className="mt-10 font-display text-[15vw] uppercase md:text-[clamp(44px,12.6vw,200px)] leading-[0.86] tracking-[-0.01em] md:mt-14"
          >
            <Line>India&apos;s answer</Line>
            <Line className="md:pl-[9%]">
              <span className="mr-[0.16em] font-serif normal-case italic tracking-normal text-wine">to</span>
              <span className="relative inline-block text-tan">
                polyester
                <svg
                  aria-hidden
                  viewBox="0 0 600 60"
                  preserveAspectRatio="none"
                  className="absolute left-[-4%] top-[44%] h-[0.2em] w-[108%] overflow-visible"
                >
                  <path
                    className="strike-path"
                    pathLength={1}
                    d="M4 38C90 14 160 44 250 28S420 10 596 30"
                    fill="none"
                    stroke="var(--color-burgundy)"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </Line>
            <Line className="md:text-right">
              world<span className="text-tan">.</span>
            </Line>
          </h2>

          <div data-body className="mt-14 grid gap-10 md:mt-24 md:grid-cols-12">
            <p data-fade className="font-serif text-[clamp(32px,3.6vw,56px)] italic leading-[1.02] md:col-span-6">
              Honestly made things are worth owning.
            </p>
            <div className="md:col-span-5 md:col-start-8">
              <p data-fade className="text-[17px] leading-relaxed text-wine/85 md:text-[19px]">
                Every DUGAZI piece is 100% combed cotton, made in India. No polyester, no blends. Preshrunk, printed with
                water-based inks, and it gets softer every wash.
              </p>
              <ul data-fade className="mt-8 flex flex-wrap gap-x-8 gap-y-2 font-mono text-[11px] uppercase tracking-[0.3em]">
                <li>Combed</li>
                <li>Preshrunk</li>
                <li>Made in Mumbai</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* velocity marquee: two crossing bands over the seam; the lower half overlaps the walk-up's studio (no dead band) */}
      <div className="relative -mb-[clamp(100px,11vw,165px)] h-[clamp(200px,22vw,330px)] overflow-x-clip bg-[linear-gradient(var(--color-cream)_50%,transparent_50%)]">
        <div className="absolute left-[-5%] top-1/2 w-[110%] -translate-y-1/2 rotate-[2.2deg] bg-tan py-3 text-wine shadow-[0_10px_30px_rgb(75_10_20/0.2)]">
          <Marquee items={SMALL} speed={36} className="font-mono text-[11px] uppercase tracking-[0.3em] md:text-[12px]" />
        </div>
        <div className="absolute left-[-5%] top-1/2 w-[110%] -translate-y-1/2 -rotate-[3deg] bg-burgundy py-3 text-cream shadow-[0_24px_60px_rgb(75_10_20/0.4)] md:py-5">
          <Marquee items={FACTS} speed={70} className="font-display text-[clamp(40px,6.6vw,104px)] uppercase leading-[1.05]" />
        </div>
      </div>
    </section>
  );
}
