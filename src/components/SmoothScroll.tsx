"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/** The live Lenis instance (null with reduced motion). Use it to stop/start scroll, e.g. under the mobile menu. */
export let lenis: Lenis | null = null;

/** Scrub value for scroll-linked timelines: Lenis already smooths the wheel; touch scroll is native, so ease it a little. */
export const scrub = () => (window.matchMedia("(hover: hover) and (pointer: fine)").matches ? true : 0.35);

export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // One rAF loop: Lenis runs on GSAP's ticker and drives ScrollTrigger. Lenis smooths the wheel, so scroll-linked
    // timelines use `scrub: true` on desktop (no second smoothing layer); touch keeps native scroll.
    const instance = new Lenis({ lerp: 0.1, autoRaf: false });
    lenis = instance;
    instance.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => instance.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      lenis = null;
    };
  }, []);

  return null;
}
