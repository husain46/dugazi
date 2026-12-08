"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { lenis } from "@/components/SmoothScroll";
import Logo from "@/components/ui/Logo";
import { reducedMotion } from "@/lib/motion";
import { play } from "@/lib/sound";

/**
 * Route change: wine + burgundy curtains wipe up, the DZ mark flashes, the next page loads underneath,
 * then the curtains leave through the top. Intercepts internal <a> clicks, so every next/link gets it.
 */
export default function PageTransition() {
  const root = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const state = useRef<"idle" | "covering" | "waiting">("idle");
  const fallback = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const el = root.current!;
    const q = gsap.utils.selector(el);

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a");
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      if (reducedMotion()) return; // plain navigation
      e.preventDefault();
      e.stopPropagation(); // keep next/link from navigating before the curtain is down
      if (state.current !== "idle") return;
      state.current = "covering";

      const href = url.pathname + url.search + url.hash;
      router.prefetch(href);
      play("swoosh");
      gsap
        .timeline({
          onComplete: () => {
            state.current = "waiting";
            lenis?.scrollTo(0, { immediate: true, force: true });
            window.scrollTo(0, 0);
            router.push(href);
            fallback.current = setTimeout(() => el.dispatchEvent(new Event("reveal")), 4000);
          },
        })
        .set(el, { autoAlpha: 1 })
        .fromTo(q("[data-layer]"), { clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0% 0 0 0)", duration: 0.7, stagger: 0.08, ease: "expo.inOut" })
        .fromTo(q("[data-mark]"), { autoAlpha: 0, scale: 0.7 }, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "back.out(2)" }, "-=0.3");
    };

    const reveal = () => {
      if (state.current !== "waiting") return;
      clearTimeout(fallback.current);
      requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        gsap
          .timeline({
            onComplete: () => {
              gsap.set(el, { autoAlpha: 0 });
              state.current = "idle";
            },
          })
          .to(q("[data-mark]"), { autoAlpha: 0, scale: 1.15, duration: 0.35, ease: "power2.in" })
          .to(q("[data-layer]"), { clipPath: "inset(0 0 100% 0)", duration: 0.8, stagger: -0.08, ease: "expo.inOut" }, 0.15);
      });
    };

    document.addEventListener("click", onClick, true);
    el.addEventListener("reveal", reveal);
    return () => {
      document.removeEventListener("click", onClick, true);
      el.removeEventListener("reveal", reveal);
    };
  }, [router]);

  // new route rendered → open the curtains
  useEffect(() => {
    root.current?.dispatchEvent(new Event("reveal"));
  }, [pathname]);

  return (
    <div ref={root} aria-hidden className="invisible pointer-events-none fixed inset-0 z-[90]">
      <div data-layer className="absolute inset-0 bg-wine" />
      <div data-layer className="absolute inset-0 grid place-items-center bg-[radial-gradient(110%_80%_at_50%_40%,#8a1428_0%,var(--color-burgundy)_50%,var(--color-wine)_100%)]">
        <div data-mark className="flex flex-col items-center text-cream">
          <Logo className="size-20 md:size-24" />
          <span className="mt-5 font-mono text-[10px] uppercase tracking-[0.3em] text-tan">Only cotton allowed</span>
        </div>
      </div>
    </div>
  );
}
