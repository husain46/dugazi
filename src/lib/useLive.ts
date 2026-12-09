"use client";

import { useEffect, type RefObject } from "react";

/**
 * Marks a section [data-live] while it is on screen. Looping decorative CSS animations inside it (hotspot pulse,
 * scroll cue, rail sway) are paused otherwise: any running animation keeps the page producing main-thread frames.
 */
export function useLive(ref: RefObject<HTMLElement | null>, margin = "80px") {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.setAttribute("data-pausable", "");
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-live", e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
}
