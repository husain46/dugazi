"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { finePointer, reducedMotion } from "@/lib/motion";

/**
 * Magnetic hover: the element leans toward the cursor; an optional inner element leans further.
 * Desktop pointers only, off for reduced motion.
 */
export function useMagnetic<T extends HTMLElement, I extends HTMLElement = HTMLElement>(strength = 0.35) {
  const ref = useRef<T>(null);
  const inner = useRef<I>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !finePointer() || reducedMotion()) return;

    const opts = { duration: 0.6, ease: "power3.out" };
    const x = gsap.quickTo(el, "x", opts);
    const y = gsap.quickTo(el, "y", opts);
    const ix = inner.current ? gsap.quickTo(inner.current, "x", opts) : null;
    const iy = inner.current ? gsap.quickTo(inner.current, "y", opts) : null;

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      x(dx * strength);
      y(dy * strength);
      ix?.(dx * strength * 0.5);
      iy?.(dy * strength * 0.5);
    };
    const leave = () => {
      x(0); y(0); ix?.(0); iy?.(0);
    };

    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [strength]);

  return { ref, inner };
}
