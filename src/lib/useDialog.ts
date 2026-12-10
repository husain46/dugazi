import { useEffect, type RefObject } from "react";
import { lenis } from "@/components/SmoothScroll";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])';
const focusables = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.getClientRects().length);

/**
 * Modal behaviour while `open`: page scroll locked (Lenis stopped), focus moved in and trapped (Tab / Shift+Tab wrap),
 * Esc calls `close`, and focus goes back to where it was on close.
 */
export function useDialog(ref: RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    const el = ref.current;
    if (!open || !el) return;
    const back = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    lenis?.stop();
    html.style.overflow = "hidden";
    if (!el.contains(document.activeElement)) (focusables(el)[0] ?? el).focus({ preventScroll: true });

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab") return;
      const f = focusables(el);
      if (!f.length) return e.preventDefault();
      const a = document.activeElement;
      const outside = !el.contains(a);
      if (e.shiftKey && (outside || a === f[0])) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && (outside || a === f[f.length - 1])) {
        e.preventDefault();
        f[0].focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      lenis?.start();
      html.style.overflow = "";
      if (back?.isConnected) back.focus({ preventScroll: true });
    };
  }, [ref, open, close]);
}

/** Style for an overlay's root: hidden overlays stay out of paint; visibility flips at once on open, after `ms` on close. */
export const layer = (open: boolean, ms: number) => ({ visibility: open ? "visible" : "hidden", transition: `visibility 0s ${open ? 0 : ms}ms` }) as const;
