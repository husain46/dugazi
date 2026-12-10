"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { finePointer, reducedMotion } from "@/lib/motion";

const INTERACTIVE = "a, button, [role='button'], label, select, summary, [data-cursor]";

/**
 * Desktop needle cursor: a small cream dot. Grows over links and buttons; over `data-cursor="View"`
 * (or "Drag", "Play"…) it becomes a bubble with that label. Turns burgundy over `data-theme="light"` sections.
 * Dot + bubble are their own compositor layers (will-change), so a mouse move is a direct transform update:
 * no repaint, no page-wide re-layerize of this long page.
 */
export default function Cursor() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!finePointer()) return;
    const el = root.current!;
    const dot = el.querySelector<HTMLElement>("[data-dot]")!;
    const bubble = el.querySelector<HTMLElement>("[data-bubble]")!;
    const label = el.querySelector<HTMLElement>("[data-label]")!;
    const html = document.documentElement;
    html.classList.add("has-cursor");

    const lag = reducedMotion() ? 0 : 1;
    const dx = gsap.quickTo(dot, "x", { duration: 0.12 * lag, ease: "power3" });
    const dy = gsap.quickTo(dot, "y", { duration: 0.12 * lag, ease: "power3" });
    const bx = gsap.quickTo(bubble, "x", { duration: 0.45 * lag, ease: "power3" });
    const by = gsap.quickTo(bubble, "y", { duration: 0.45 * lag, ease: "power3" });

    let shown = false;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!shown) {
        shown = true;
        gsap.set([dot, bubble], { x: e.clientX, y: e.clientY });
        gsap.to(el, { autoAlpha: 1, duration: 0.3 });
      }
      dx(e.clientX);
      dy(e.clientY);
      bx(e.clientX);
      by(e.clientY);
    };

    let lastTarget: Element | null = null;
    const apply = (t: Element) => {
      el.toggleAttribute("data-light", !!t.closest?.("[data-theme='light']"));
      const hit = t.closest?.(INTERACTIVE);
      const text = hit?.getAttribute("data-cursor");
      if (text) label.textContent = text;
      gsap.to(bubble, { scale: text ? 1 : 0.2, autoAlpha: text ? 1 : 0, duration: text ? 0.5 : 0.25, ease: "expo.out", overwrite: "auto" });
      gsap.to(dot, { scale: text ? 0 : hit ? 4.5 : 1, opacity: hit && !text ? 0.35 : 1, duration: 0.4, ease: "expo.out", overwrite: "auto" });
    };
    const over = (e: PointerEvent) => {
      if (e.target === lastTarget) return;
      lastTarget = e.target as Element;
      apply(lastTarget);
    };

    const leave = () => {
      shown = false;
      gsap.to(el, { autoAlpha: 0, duration: 0.2 });
    };
    const down = () =>
      [dot, bubble].forEach((n) => gsap.to(n, { scale: Number(gsap.getProperty(n, "scale")) * 0.8, duration: 0.15, overwrite: "auto" }));
    const up = () => lastTarget && apply(lastTarget);

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerover", over, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    html.addEventListener("pointerleave", leave);
    return () => {
      html.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      html.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div ref={root} aria-hidden className="group pointer-events-none invisible fixed left-0 top-0 z-[95] opacity-0">
      <div
        data-bubble
        className="invisible absolute -left-11 -top-11 grid size-22 scale-[0.2] opacity-0 will-change-transform place-items-center rounded-full bg-cream text-burgundy shadow-[0_10px_30px_-10px_rgb(0_0_0/0.5)] group-data-light:bg-burgundy group-data-light:text-cream"
      >
        <span data-label className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em]" />
      </div>
      <div data-dot className="absolute -left-1 -top-1 size-2 rounded-full [will-change:transform,opacity] bg-cream group-data-light:bg-burgundy" />
    </div>
  );
}
