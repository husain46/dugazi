"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { gsap } from "gsap";
import { scrub } from "@/components/SmoothScroll";
import { dprCap, hasWebGL, mountGL } from "@/lib/gl";
import { finePointer, lowEnd, reducedMotion } from "@/lib/motion";
import type { ChromeState } from "./chrome";
import { near } from "@/lib/near";

gsap.registerPlugin(ScrollTrigger);

/**
 * The footer's giant DUGAZI: cream particles gather into the word as you scroll to the end, then it settles into
 * extruded chrome with a slow light sweep (chrome.ts). Reduced motion / low-end / no WebGL: chrome-gradient Anton.
 */
export default function ChromeWord() {
  const host = useRef<HTMLDivElement>(null);
  const [flat, setFlat] = useState(false);

  useEffect(() => near(host.current, () => {
    const el = host.current!;
    const toFlat = () => setFlat(true);
    if (reducedMotion() || lowEnd() || !hasWebGL()) return toFlat();
    const state: ChromeState = { p: 0, mx: 0, my: 0 };
    const gl = mountGL(
      el,
      async () => {
        const { createChrome } = await import("./chrome");
        return createChrome({ dpr: dprCap(2, 1.5), state, lite: window.innerWidth < 768 });
      },
      { onFail: toFlat, margin: "100% 0px", prefetch: "250% 0px" },
    );
    // forms while the word comes up from the bottom of the screen; solid by the time it is fully in view
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom bottom",
      scrub: scrub(),
      onUpdate: (s) => (state.p = s.progress),
    });
    // short pages: the word may never be able to scroll fully into view
    const settle = () => {
      if (ScrollTrigger.maxScroll(window) <= st.start) state.p = 1;
    };
    settle();
    ScrollTrigger.addEventListener("refresh", settle);
    const move = (e: PointerEvent) => {
      state.mx = (e.clientX / innerWidth) * 2 - 1;
      state.my = (e.clientY / innerHeight) * 2 - 1;
    };
    if (finePointer()) addEventListener("pointermove", move, { passive: true });
    return () => {
      st.kill();
      ScrollTrigger.removeEventListener("refresh", settle);
      removeEventListener("pointermove", move);
      gl.destroy();
    };
  }), []);

  return (
    <div ref={host} aria-hidden className="relative aspect-[100/38] w-full">
      {flat && (
        <p className="chrome-text absolute inset-0 grid place-items-center font-display text-[35vw] uppercase leading-none tracking-[0.005em]">Dugazi</p>
      )}
    </div>
  );
}
