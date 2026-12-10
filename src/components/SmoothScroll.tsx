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

/**
 * Sections with `.cv-flow` start at an estimated height and are laid out when they come near (content-visibility,
 * see globals.css); the real height is then remembered. Scroll triggers are only created near their section (lib/near),
 * after the ones above have rendered, so positions are normally exact. If a section's real height ever differs while
 * a trigger below it already exists (an anchor jump, a resize), re-measure once.
 */
function useFlowGuard() {
  useEffect(() => {
    const seen = new WeakMap<Element, number>();
    let timer = 0;
    const onState = (e: Event) => {
      const el = e.target as HTMLElement;
      if (!el.classList?.contains("cv-flow")) return;
      const h = el.offsetHeight;
      const before = seen.get(el);
      seen.set(el, h);
      if (before === undefined || before === h || (e as Event & { skipped: boolean }).skipped) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      if (!ScrollTrigger.getAll().some((t) => t.start > top)) return;
      clearTimeout(timer);
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    };
    // record the estimate first (skipped), then compare when it renders
    const init = () => document.querySelectorAll(".cv-flow").forEach((el) => seen.has(el) || seen.set(el, (el as HTMLElement).offsetHeight));
    init();
    const mo = new MutationObserver(init); // client navigations bring new sections
    mo.observe(document.body, { childList: true }); // <main> is swapped on navigation (direct child of body)
    document.addEventListener("contentvisibilityautostatechange", onState, true);
    return () => {
      mo.disconnect();
      clearTimeout(timer);
      document.removeEventListener("contentvisibilityautostatechange", onState, true);
    };
  }, []);
}

/**
 * `/#dz-circle` and friends: land on the target and keep it aligned while the page settles (sections above get their
 * real heights as they render), for a moment or until the visitor scrolls. On load, on in-page hash links and when a
 * client navigation brings a page with a hash.
 */
function useHashAlign() {
  useEffect(() => {
    let until = 0;
    let raf = 0;
    const align = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const el = id ? document.getElementById(id) : null;
      if (!el) return;
      // headings / anchors inside a section keep clear of the fixed header (scroll-margin-top in globals.css)
      const top = el.getBoundingClientRect().top - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0);
      if (Math.abs(top) < 2) return;
      const y = top + window.scrollY;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    };
    const settle = () => {
      if (!location.hash) return;
      until = performance.now() + 2500;
      cancelAnimationFrame(raf);
      const loop = () => {
        align();
        if (performance.now() < until) raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      until = 0;
    };
    let url = location.pathname + location.hash;
    settle();
    // <main> swapped by a client navigation (only when the URL changed: a dialog portal must not re-jump)
    const mo = new MutationObserver(() => {
      const now = location.pathname + location.hash;
      if (now === url) return;
      url = now;
      settle();
    });
    mo.observe(document.body, { childList: true });
    const onHash = () => ((url = location.pathname + location.hash), settle());
    window.addEventListener("hashchange", onHash);
    const opts = { passive: true } as const;
    window.addEventListener("wheel", stop, opts);
    window.addEventListener("touchstart", stop, opts);
    window.addEventListener("keydown", stop);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchstart", stop);
      window.removeEventListener("keydown", stop);
    };
  }, []);
}

export default function SmoothScroll() {
  useFlowGuard();
  useHashAlign();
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
