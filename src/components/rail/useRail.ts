"use client";

import { useEffect, useRef, type RefObject } from "react";
import { finePointer, reducedMotion } from "@/lib/motion";
import { useLive } from "@/lib/useLive";
import { Sway } from "./sway";

/** Mark one piece hot (or not): [data-on] on it, [data-hot] on the rail, kick its swing. */
function setHot(r: HTMLElement, el: HTMLElement, on: boolean, dir: number, s: Sway | null) {
  if (on) r.querySelectorAll("[data-piece][data-on]").forEach((p) => p !== el && p.removeAttribute("data-on"));
  el.toggleAttribute("data-on", on);
  r.toggleAttribute("data-hot", on);
  s?.hot(el, on, dir);
}

/**
 * Shared rail behaviour (home + shop). `root` holds [data-piece] elements (re-scanned when `key` changes).
 *  - images: each piece's cut-out is set as --img once the rail is within ~1 screen (the strips use it)
 *  - sway: CSS rest sway on the pieces that are on screen ([data-vis]); spring kicks on hover / throw (sway.ts); none for reduced motion
 *  - hot: hover / focus marks a piece [data-on] (steel glint, tag, light) and the rail [data-hot] (others dim)
 *  - touch: the first tap on a piece shows its tag; the second tap opens the product
 * Returns { onHot, sway, block } — set block.current = true right after a drag to swallow the click.
 */
export function useRail(root: RefObject<HTMLElement | null>, key: unknown) {
  const sway = useRef<Sway | null>(null);
  const block = useRef(false);

  useLive(root); // the rest sway (CSS) only runs while the rail is on screen

  const onHot = (el: HTMLElement, on: boolean, dir: number) => root.current && setHot(root.current, el, on, dir, sway.current);

  useEffect(() => {
    const r = root.current!;
    const pieces = [...r.querySelectorAll<HTMLElement>("[data-piece]")];
    const s = new Sway(reducedMotion());
    sway.current = s;
    pieces.forEach((p) => s.add(p));

    const load = () =>
      pieces.forEach((p) => {
        const src = p.dataset.img;
        if (src && !p.style.getPropertyValue("--img")) p.style.setProperty("--img", `url("${src}")`);
      });
    const near = new IntersectionObserver(([e]) => e.isIntersecting && load(), { rootMargin: "100% 0px" });
    near.observe(r);
    // [data-vis] = this piece is on screen: only those sway and get a compositor layer (CSS)
    const vis = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute("data-vis", e.isIntersecting)), { rootMargin: "40px" });
    pieces.forEach((p) => vis.observe(p));

    // touch: first tap = show the tag, second = open. Window capture runs before PageTransition's listener.
    const click = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.("[data-piece-link]");
      const piece = a?.closest<HTMLElement>("[data-piece]");
      if (!a || !piece || !r.contains(a)) {
        if (!finePointer() && r.hasAttribute("data-hot") && !(e.target as Element).closest?.("[data-piece]")) {
          r.querySelectorAll<HTMLElement>("[data-piece][data-on]").forEach((p) => setHot(r, p, false, 1, s));
        }
        return;
      }
      if (block.current || (!finePointer() && !piece.hasAttribute("data-on"))) {
        e.preventDefault();
        e.stopPropagation();
        if (!block.current) setHot(r, piece, true, 1, s);
      }
      block.current = false;
    };
    window.addEventListener("click", click, true);
    return () => {
      near.disconnect();
      vis.disconnect();
      s.destroy();
      sway.current = null;
      window.removeEventListener("click", click, true);
    };
  }, [root, key]);

  return { onHot, sway, block };
}
