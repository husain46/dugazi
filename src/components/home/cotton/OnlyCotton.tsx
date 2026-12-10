"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SlashLabel from "@/components/ui/SlashLabel";
import { scrub } from "@/components/SmoothScroll";
import { getProduct } from "@/data/products";
import { dprCap, hasWebGL, mountGL } from "@/lib/gl";
import { finePointer, lowEnd, reducedMotion } from "@/lib/motion";
import type { CottonState } from "./particles";
import { antonReady, drawWords, wordsLayout } from "./words";
import { near } from "@/lib/near";

gsap.registerPlugin(ScrollTrigger);

const polo = getProduct("heritage-rugby-polo")!;
const COUNTERS = [
  { value: 100, unit: "%", label: "Cotton" },
  { value: 0, unit: "%", label: "Polyester" },
  { value: 280, unit: "", label: "GSM" },
];

/** Very weak devices get the still words: no WebGL, or a lite phone that is also tiny on memory/cores. */
const tooWeak = () => {
  if (!hasWebGL()) return true;
  const n = navigator as Navigator & { deviceMemory?: number };
  return lowEnd() && ((n.deviceMemory ?? 8) <= 2 || (n.hardwareConcurrency ?? 8) <= 2);
};

/**
 * Scene 6: "Only cotton allowed". Nero, sticky. The Rugby Polo model breaks into cotton particles (sampled from his
 * cut-out, his own colours first), they swirl in warm light, then settle into ONLY COTTON ALLOWED; counters count up.
 * Scrubbed both ways. Desktop: the cursor pushes fibres away. Particles: 25k desktop · 8k phone · 4k lite.
 * Reduced motion / very weak devices: the formed words as a still + final counters.
 */
export default function OnlyCotton({ model }: { model: string }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const stillRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => near(root.current, () => {
    const el = root.current!;
    const st = stage.current!;
    const q = gsap.utils.selector(el);
    let still = reducedMotion() || tooWeak();
    const mobile = window.innerWidth < 768;
    const nums = q<HTMLElement>("[data-num]");
    const rolls = q<HTMLElement>("[data-roll]");
    const counters = q<HTMLElement>("[data-counters]")[0];

    const setCount = (k: number) => {
      nums.forEach((n) => (n.textContent = String(Math.round(+n.dataset.num! * k))));
      rolls.forEach((r) => (r.style.transform = `translateY(${-90 * k}%)`)); // 9 → 0
    };

    // counters sit under the words; the still draws the words themselves
    let alive = true;
    const place = () =>
      antonReady().then(() => {
        if (!alive) return;
        const W = st.clientWidth;
        const H = st.clientHeight;
        const w = wordsLayout(W, H);
        counters.style.top = `${w.bottom + Math.max(28, H * 0.06)}px`;
        const cv = stillRef.current;
        if (still && cv) {
          const k = Math.min(window.devicePixelRatio || 1, 2);
          cv.width = W * k;
          cv.height = H * k;
          drawWords(cv.getContext("2d")!, w, W, k);
        }
      });
    void place();
    const ro = new ResizeObserver(() => void place());
    ro.observe(st);

    const toStill = () => {
      still = true;
      el.style.height = "100svh";
      gsap.set(q("[data-intro], [data-hint]"), { autoAlpha: 0 });
      setCount(1);
      void place();
    };
    if (still) {
      toStill();
      return () => {
        alive = false;
        ro.disconnect();
      };
    }

    const state: CottonState = { burst: 0, form: 0, mouse: { x: 0, y: 0, on: 0 } };
    const count = lowEnd() ? 4000 : mobile ? 8000 : 25000;
    let tl: gsap.core.Timeline | undefined;
    const ctx = gsap.context(() => {
      const c = { k: 0 };
      tl = gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: scrub() },
        })
        .to(q("[data-intro]"), { autoAlpha: 0, y: -16, duration: 0.06 }, 0.04)
        .to(q("[data-hint]"), { autoAlpha: 0, duration: 0.04 }, 0.02)
        .to(state, { burst: 1, duration: 0.42 }, 0.05)
        .to(state, { form: 1, duration: 0.36, ease: "power1.inOut" }, 0.4)
        .from(q("[data-counter]"), { autoAlpha: 0, yPercent: 40, duration: 0.06, stagger: 0.025, ease: "power2.out" }, 0.74)
        .to(c, { k: 1, duration: 0.12, ease: "power2.out", onUpdate: () => setCount(c.k) }, 0.75)
        .set({}, {}, 1);
    }, el);

    const gl = mountGL(
      host.current!,
      async () => {
        const { createCotton } = await import("./particles");
        return createCotton({ src: model, count, dpr: dprCap(), state, mobile, size: () => [st.clientWidth, st.clientHeight] });
      },
      // the next scene took the context: jump the (touch-smoothed) scrub to where the scroll already is, then freeze
      // warm: the walk-up above is 2D, so the slot is usually free: compile while the reader pauses there
      { warm: "120% 0px", onFail: () => (ctx.revert(), toStill()), onFreeze: () => void (tl?.scrollTrigger && tl.progress(tl.scrollTrigger.progress)) },
    );

    // desktop: fibres move away from the cursor
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = st.getBoundingClientRect();
      Object.assign(state.mouse, { x: e.clientX - r.left, y: e.clientY - r.top, on: 1 });
    };
    const onLeave = () => (state.mouse.on = 0);
    if (finePointer()) {
      st.addEventListener("pointermove", onMove);
      st.addEventListener("pointerleave", onLeave);
    }

    return () => {
      alive = false;
      ro.disconnect();
      ctx.revert();
      gl.destroy();
      st.removeEventListener("pointermove", onMove);
      st.removeEventListener("pointerleave", onLeave);
    };
  }, "150% 0px 150% 0px"), [model]);

  return (
    <section ref={root} id="only-cotton" aria-labelledby="only-cotton-title" className="cv relative h-[330svh] bg-nero md:h-[420svh]">
      <div ref={stage} className="sticky top-0 h-svh overflow-hidden">
        {/* one warm spotlight from above */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(42% 60% at 50% 18%, rgb(189 164 119 / 0.2), transparent 70%), radial-gradient(70% 50% at 50% 100%, rgb(75 10 20 / 0.55), transparent 75%)",
          }}
        />
        <div ref={host} aria-hidden className="absolute inset-0" />
        <canvas ref={stillRef} aria-hidden className="pointer-events-none absolute inset-0 size-full" />

        <h2 id="only-cotton-title" className="sr-only">
          Only cotton allowed. 100% cotton, 0% polyester, 280 GSM.
        </h2>

        <div className="absolute inset-x-0 top-[88px] z-10 mx-auto flex max-w-[1400px] px-5 md:top-[104px] md:px-10">
          <SlashLabel parts={["Record 03", "Only cotton"]} className="text-cream-2" />
        </div>

        {/* at the start, beside him */}
        <div data-intro className="absolute left-5 top-[136px] z-10 md:left-auto md:right-[max(40px,calc(50vw-560px))] md:top-[42%] md:max-w-[280px] md:text-right">
          <p className="font-serif text-[clamp(26px,3vw,44px)] italic leading-none text-cream">Look closer.</p>
          <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.22em] text-tan md:text-[11px]">
            {polo.name} · {polo.gsm} GSM
          </p>
        </div>
        <p data-hint className="absolute inset-x-0 bottom-7 z-10 text-center font-mono text-[10px] uppercase tracking-[0.3em] text-cream-2/75">
          Scroll — it&apos;s all cotton
        </p>

        {/* counters, placed under the words in JS */}
        <div data-counters className="absolute inset-x-0 top-[70%] z-10 mx-auto flex max-w-[860px] justify-center gap-[clamp(22px,7vw,110px)] px-5">
          {COUNTERS.map((c) => (
            <div key={c.label} data-counter className="text-center">
              <p className="font-display text-[clamp(34px,4.6vw,72px)] leading-none text-cream tabular-nums">
                {c.value ? (
                  <span data-num={c.value}>0</span>
                ) : (
                  // 0% polyester: an odometer that rolls 9 → 0
                  <span className="inline-block h-[1em] overflow-hidden align-top">
                    <span data-roll className="flex flex-col">
                      {[9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((d) => (
                        <span key={d} className="block h-[1em] leading-none">
                          {d}
                        </span>
                      ))}
                    </span>
                  </span>
                )}
                {c.unit}
              </p>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.26em] text-tan md:mt-3 md:text-[11px]">{c.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
