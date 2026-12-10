"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Grain from "@/components/Grain";
import { onIntroDone } from "@/lib/intro";
import { reducedMotion } from "@/lib/motion";

gsap.registerPlugin(ScrollTrigger);

/** "UMANG" set like a gig poster: every letter a different cut (only our own fonts), slightly off the baseline. */
const LETTERS = [
  { ch: "U", cls: "font-display", rot: -4, y: 0.02 },
  { ch: "M", cls: "font-serif italic text-[1.18em] -mx-[0.02em]", rot: 3, y: -0.05 },
  { ch: "A", cls: "font-sans font-black bg-cream text-burgundy px-[0.08em] leading-[0.95] text-[0.86em]", rot: -2, y: 0.04 },
  { ch: "N", cls: "font-display text-transparent [-webkit-text-stroke:0.035em_var(--color-cream)]", rot: 5, y: -0.02 },
  { ch: "G", cls: "font-serif text-[1.1em]", rot: -6, y: 0.03 },
];

/**
 * Head-and-shoulders silhouette of a man, no features at all: a placeholder until DUGAZI sends Umang's portrait
 * (public/assets/about/umang.jpg replaces it automatically). Never a generated face.
 */
function Silhouette() {
  return (
    <svg viewBox="0 0 400 500" aria-hidden className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMax meet">
      <defs>
        <linearGradient id="sil" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a0a10" />
          <stop offset="0.55" stopColor="#1a0b0d" />
          <stop offset="1" stopColor="#141211" />
        </linearGradient>
        <linearGradient id="sil-rim" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0" stopColor="#fff3d6" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#fff3d6" stopOpacity="0.08" />
          <stop offset="1" stopColor="#fff3d6" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <path
        d="M168 262C150 246 134 214 132 178C128 128 146 84 186 72C206 66 232 68 248 80C270 96 278 130 274 164C282 166 288 182 282 200C278 214 272 222 266 228C260 246 250 258 238 266L240 300C280 314 340 330 368 356C392 380 398 440 400 500H0C2 440 10 384 36 360C64 332 124 314 164 302Z"
        fill="url(#sil)"
        stroke="url(#sil-rim)"
        strokeWidth="1.5"
      />
      {/* tee neckline + coat lapels, barely there */}
      <g fill="none" stroke="#fff3d6" strokeOpacity="0.07" strokeWidth="1.5">
        <path d="M172 304Q204 330 238 302" />
        <path d="M164 304L132 384L190 500M240 302L272 382L224 500" />
      </g>
    </svg>
  );
}

/**
 * About 1: the founder. Deep burgundy, one glowing cream sun-halo, the portrait inside it (or the silhouette), UMANG in
 * mixed gig-poster letters. Scroll: halo, figure and name drift at different speeds.
 */
export default function Founder({ photo }: { photo: string | null }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reducedMotion()) return;
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const ctx = gsap.context(() => {
      // parallax: halo slowest, figure, then the name fastest
      const st = { trigger: el, start: "top top", end: "bottom top", scrub: true };
      gsap.to(q("[data-halo]"), { yPercent: 18, scale: 1.06, ease: "none", scrollTrigger: st });
      gsap.to(q("[data-figure]"), { yPercent: 8, ease: "none", scrollTrigger: st });
      gsap.to(q("[data-name]"), { yPercent: -40, ease: "none", scrollTrigger: st });
    }, el);
    const off = onIntroDone(() => {
      const tl = gsap.timeline({ delay: 0.15 });
      tl.set(q("[data-hero-in]"), { visibility: "visible" }, 0) // hidden by CSS until now (no flash before the intro)
        .fromTo(q("[data-halo]"), { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 1.6, ease: "expo.out" })
        .fromTo(q("[data-figure]"), { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 1.4, ease: "expo.out" }, 0.2)
        .fromTo(
          q("[data-letter]"),
          { autoAlpha: 0, yPercent: 60, rotate: (i) => (i % 2 ? 14 : -14) },
          { autoAlpha: 1, yPercent: 0, rotate: (i) => LETTERS[i].rot, duration: 1.1, stagger: 0.07, ease: "expo.out" },
          0.45,
        )
        .fromTo(q("[data-fade]"), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.08, ease: "power3.out" }, 0.9);
    });
    return () => {
      off?.();
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={root}
      aria-labelledby="founder-name"
      className="relative h-svh min-h-[640px] overflow-hidden bg-burgundy text-cream md:min-h-[720px]"
    >
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_42%,#8f0f2c_0%,var(--color-burgundy)_45%,var(--color-wine)_100%)]" />

      {/* sun-halo + portrait */}
      <div data-hero-in className="absolute inset-x-0 bottom-0 top-[13%] mx-auto w-[min(92vw,62svh,640px)]">
        <div
          data-halo
          aria-hidden
          className="absolute left-1/2 will-change-transform top-0 aspect-square w-full -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,#fff8e6_0%,#fff3d6_58%,#ffe2ad_88%,#f6c98a_100%)] shadow-[0_0_80px_10px_rgb(255_226_173/0.35),0_0_220px_40px_rgb(255_200_150/0.18)]"
        />
        <div data-figure className="will-change-transform absolute inset-x-[-2%] bottom-0 top-[12%] md:inset-x-[-14%] md:top-[7%]">
          {photo ? (
            <Image src={photo} alt="Umang, founder of DUGAZI" fill priority sizes="(max-width: 768px) 92vw, 640px" className="object-contain object-bottom" />
          ) : (
            <Silhouette />
          )}
        </div>
      </div>

      {/* UMANG */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[7%] flex flex-col items-center md:bottom-[9%]">
        <h1 data-name id="founder-name" aria-label="Umang" className="will-change-transform flex items-end text-[clamp(84px,19vw,260px)] uppercase leading-[0.82] text-cream [text-shadow:0_12px_40px_rgb(40_0_10/0.45)]">
          {LETTERS.map((l, i) => (
            <span key={i} data-letter data-hero-in aria-hidden className={`inline-block ${l.cls}`} style={{ transform: `translateY(${l.y}em) rotate(${l.rot}deg)` }}>
              {l.ch}
            </span>
          ))}
        </h1>
        <p data-fade data-hero-in className="mt-5 font-mono text-[11px] uppercase tracking-[0.3em] text-cream/85 md:text-[12px]">
          Founder, DUGAZI
        </p>
      </div>

      {/* corners */}
      <p data-fade data-hero-in className="absolute left-5 top-[max(96px,13%)] max-w-[22ch] max-md:hidden font-serif text-[clamp(18px,1.7vw,24px)] italic leading-snug text-cream/90 md:left-10">
        Grew up in his father&apos;s metal workshop.
      </p>
      <p data-fade data-hero-in className="absolute right-5 top-[max(96px,13%)] text-right font-mono text-[10px] uppercase leading-relaxed tracking-[0.24em] text-cream/60 max-md:hidden md:right-10">
        Mumbai
        <br />
        Est. 2025
      </p>
      <Grain absolute opacity={0.07} />
    </section>
  );
}
