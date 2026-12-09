"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Button from "@/components/ui/Button";
import SlashLabel from "@/components/ui/SlashLabel";
import { formatPrice, getProduct } from "@/data/products";
import { introDone, onIntroDone } from "@/lib/intro";
import { reducedMotion } from "@/lib/motion";
import { useLive } from "@/lib/useLive";
import HeroLens from "./HeroLens";

gsap.registerPlugin(ScrollTrigger);

const CUTOUT = "/assets/film/hero-cutout.webp";
const polo = getProduct("heritage-rugby-polo")!;

/**
 * Home hero, KENLESS-style: giant DUGAZI behind the model, model cut out in front, cotton lens on top.
 * Media: `film.webm` (alpha) > `film.mp4` (opaque, feathered into the stage) > the cut-out still.
 * Intro plays from onIntroDone(); scroll scrubs a slow push-in.
 */
export default function Hero({ film, macro }: { film: { webm: string | null; mp4: string | null }; macro: string | null }) {
  const root = useRef<HTMLElement>(null);
  const media = useRef<HTMLImageElement | HTMLVideoElement | null>(null);
  useLive(root, "0px");
  const [lensOn, setLensOn] = useState(false);
  const hasVideo = !!(film.webm || film.mp4);

  useEffect(() => {
    const el = root.current!;
    if (reducedMotion()) return;
    const q = gsap.utils.selector(el);
    // Exit: the hero is sticky and the manifesto slides up over it (its top edge casts a deep-wine shadow, see
    // Manifesto). Meanwhile a slow push-in; no colour wash over the cream letters. Hidden once fully covered.
    const ctx = gsap.context(() => {
      gsap
        .timeline({
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: () => `+=${el.offsetHeight}`,
            scrub: true,
            onLeave: () => gsap.set(el, { visibility: "hidden" }),
            onEnterBack: () => gsap.set(el, { visibility: "visible" }),
          },
        })
        .to(q("[data-model-scroll]"), { scale: 1.08, yPercent: 3, ease: "none" }, 0)
        .to(q("[data-word-scroll]"), { scale: 1.03, yPercent: 16, ease: "none" }, 0)
        .to(q("[data-corners]"), { autoAlpha: 0, y: -40, ease: "none", duration: 0.3 }, 0);
    }, el);

    // a hero film (when present) only plays on screen
    const video = media.current instanceof HTMLVideoElement ? media.current : null;
    const io =
      video &&
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && el.style.visibility !== "hidden") void video.play().catch(() => {});
        else video.pause();
      });
    if (io) io.observe(el);

    // arriving through a page transition (intro already done): let the curtain clear first
    const delay = introDone() ? 0.45 : 0;
    const off = onIntroDone(() =>
      ctx.add(() =>
        gsap
          .timeline({ delay, onComplete: () => setLensOn(true) })
          .from(q("[data-letter]"), { yPercent: 108, duration: 1.6, stagger: 0.065, ease: "expo.out" }, 0)
          .from(q("[data-model-in]"), { yPercent: 12, scale: 1.08, autoAlpha: 0, duration: 1.9, ease: "expo.out" }, 0.12)
          .from(q("[data-spot]"), { autoAlpha: 0, duration: 2.2, ease: "power2.out" }, 0)
          .from(q("[data-corner]"), { y: 24, autoAlpha: 0, duration: 1.1, stagger: 0.09, ease: "power3.out" }, 0.75)
          .set(q("[data-hero-in]"), { visibility: "visible" }, 0),
      ),
    );
    return () => {
      off();
      io?.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={root}
      aria-label="DUGAZI — Record 03"
      className="sticky top-[min(0px,calc(100svh-620px))] h-svh min-h-[620px] overflow-hidden bg-[radial-gradient(85%_70%_at_50%_40%,#9a1530_0%,var(--color-burgundy)_45%,var(--color-wine)_100%)]"
    >
      {/* one warm spotlight from above */}
      <div
        data-spot
        aria-hidden
        className="absolute left-1/2 top-[-30%] h-[115%] w-[min(1100px,120vw)] -translate-x-1/2 bg-[radial-gradient(closest-side,rgb(255_210_165/0.2),rgb(255_210_165/0.05)_60%,transparent)]"
      />

      {/* layer 1: the word */}
      <div
        data-word-scroll
        className="absolute inset-x-0 top-[14%] flex justify-center will-change-transform md:top-[clamp(104px,calc(100%-250px-29.5vw),27%)]"
      >
        <h1
          data-hero-in
          aria-label="Dugazi"
          className="flex select-none overflow-hidden pt-[0.04em] font-display text-[35.5vw] uppercase leading-[0.8] tracking-[-0.005em] text-cream md:text-[35vw]"
        >
          {"DUGAZI".split("").map((l, i) => (
            <span key={i} data-letter aria-hidden className="block">
              {l}
            </span>
          ))}
        </h1>
      </div>

      {/* layer 2: the model, cut out in front of the word */}
      {/* scroll-scaled layers are will-change: rasterised once, scaled on the GPU (no re-raster per frame) */}
      <div data-model-scroll className="absolute bottom-[-2svh] left-1/2 h-[74svh] origin-[50%_30%] -translate-x-1/2 will-change-transform md:bottom-[-7svh] md:h-[93svh]">
        <div data-model-in data-hero-in className="relative h-full">
          {hasVideo ? (
            <video
              ref={(v) => void (media.current = v)}
              className={`relative h-full w-auto max-w-none ${film.webm ? "hero-fade" : "hero-feather"}`}
              poster={CUTOUT}
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
            >
              {film.webm && <source src={film.webm} type="video/webm" />}
              {film.mp4 && <source src={film.mp4} type="video/mp4" />}
            </video>
          ) : (
            <Image
              ref={(i) => void (media.current = i)}
              src={CUTOUT}
              alt={`DUGAZI model wearing the ${polo.name}`}
              width={1280}
              height={1600}
              priority
              sizes="(max-width: 768px) 110vw, 76svh"
              className="hero-fade relative h-full w-auto max-w-none"
            />
          )}
        </div>
      </div>

      <HeroLens stage={root} media={media} macro={macro} active={lensOn} />

      {/* floor + scroll dim */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] bg-[linear-gradient(to_top,var(--color-wine)_0%,rgb(75_10_20/0.92)_22%,rgb(75_10_20/0.55)_55%,rgb(75_10_20/0)_100%)] md:h-[22%]"
      />

      {/* corner info */}
      <div
        data-corners
        className="absolute inset-x-0 bottom-0 z-10 mx-auto grid max-w-[1400px] gap-5 px-5 pb-6 md:flex md:items-end md:justify-between md:px-10 md:pb-9"
      >
        <div data-corner data-hero-in className="hero-copy">
          <SlashLabel parts={["Record 03", "SS '26"]} className="text-cream" />
          <p className="mt-3 font-serif text-[clamp(30px,3vw,44px)] italic leading-none text-cream">Only cotton allowed.</p>
          <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-cream-2/75">
            {polo.name} <span className="text-tan">·</span> {formatPrice(polo.price)}
          </p>
        </div>

        <div data-corner data-hero-in aria-hidden className="hidden flex-col items-center gap-3 pb-1 md:flex">
          <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-cream-2/70">Scroll</span>
          <span className="scroll-cue block h-12 w-px origin-top bg-cream/70" />
        </div>

        <div data-corner data-hero-in className="flex items-center justify-between gap-4 md:flex-col md:items-end">
          <span className="hidden md:block">
            <SlashLabel parts={["100% Cotton", "Made in India"]} className="text-cream-2" />
          </span>
          <p className="order-2 text-right font-mono text-[10px] uppercase leading-relaxed tracking-[0.22em] text-cream-2 md:hidden">
            100% Cotton
            <br />
            Made in India
          </p>
          <Button href="/drop" className="whitespace-nowrap max-md:h-12 max-md:px-6">
            Shop the drop
          </Button>
        </div>
      </div>
    </section>
  );
}
