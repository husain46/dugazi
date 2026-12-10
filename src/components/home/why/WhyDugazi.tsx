"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SectionHeading from "@/components/ui/SectionHeading";
import { products } from "@/data/products";
import { finePointer, reducedMotion } from "@/lib/motion";
import GsmSwatch from "./GsmSwatch";
import { near } from "@/lib/near";

gsap.registerPlugin(ScrollTrigger);

export const ICON = "size-11 md:size-12 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round] [stroke-width:1.5]";
export const CARDS: { title: string; line: string; icon: ReactNode }[] = [
  {
    title: "100% Combed Cotton",
    line: "No polyester. Ever.",
    icon: (
      // cotton boll on its calyx
      <svg viewBox="0 0 48 48" className={ICON}>
        <path d="M16 27c-5 .5-8-5-4-8-1-5 5-8 8.5-5 1.5-5 9.5-5 11 0 4-3 9.5 1 7.5 5.5 4 3 1 9-4 7.5" />
        <path d="M16 27c1 4 6 5 8 2 2 3 7 2 8.5-1.5" />
        <path d="M20.5 14c1 3 .5 6-1.5 8M31.5 14c-1 3-.5 6 1.5 8M24 13v9" opacity=".55" />
        <path d="M17 31l4 4 3-3 3 3 4-4M24 35v8" />
      </svg>
    ),
  },
  {
    title: "Preshrunk",
    line: "Fits the same after every wash.",
    icon: (
      // tee with arrows pressing in
      <svg viewBox="0 0 48 48" className={ICON}>
        <path d="M18 9l-7 4-4 8 5 2.5 2-3.5V39h20V20l2 3.5 5-2.5-4-8-7-4c-1 3-3.5 4.5-6 4.5S19 12 18 9z" />
        <path d="M2.5 31h6m0 0l-2.5-2.5M8.5 31L6 33.5M45.5 31h-6m0 0l2.5-2.5M39.5 31l2.5 2.5" />
      </svg>
    ),
  },
  {
    title: "Water-based Inks",
    line: "Soft prints that breathe.",
    icon: (
      // ink drop with a wave
      <svg viewBox="0 0 48 48" className={ICON}>
        <path d="M24 6c6 8.5 12 15 12 22.5a12 12 0 0 1-24 0C12 21 18 14.5 24 6z" />
        <path d="M16.5 30c2.5-2 5-2 7.5 0s5 2 7.5 0" />
        <path d="M19 37c1.5 1.2 3.2 1.8 5 1.8" opacity=".55" />
      </svg>
    ),
  },
  {
    title: "Made in India",
    line: "Cut and stitched in Mumbai.",
    icon: (
      // needle and thread
      <svg viewBox="0 0 48 48" className={ICON}>
        <path d="M38.5 6.5L13 32l-3 6 6-3L41.5 9.5a2.1 2.1 0 0 0-3-3z" />
        <path d="M36 11.5l1.8-1.8" />
        <path d="M37.5 10.5c3 4 1 9-4 10.5-7 2-12 4-12.5 9-.4 4 3.5 7.5 9 6.5 4-.8 6 1 6.5 4" />
      </svg>
    ),
  },
];

const STOPS = [
  { gsm: 180, label: "Light · summer tees" },
  { gsm: 220, label: "Mid · everyday" },
  { gsm: 240, label: "Heavy · oversized" },
  { gsm: 280, label: "Heavyweight · joggers" },
];
const nearest = (g: number) => STOPS.reduce((a, b) => (Math.abs(b.gsm - g) < Math.abs(a.gsm - g) ? b : a));
const pct = (g: number) => ((g - 180) / 100) * 100;

/** One glass card: tilts toward the cursor (max 8°) with a light sweep; lifts on tap (touch). */
export function Card({ i, title, line, icon }: { i: number; title: string; line: string; icon: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => near(ref.current, () => {
    const el = ref.current!;
    if (!finePointer() || reducedMotion()) return;
    const glare = el.querySelector<HTMLElement>("[data-glare]")!;
    const sweep = el.querySelector<HTMLElement>("[data-sweep]")!;
    gsap.set(el, { transformPerspective: 900 });
    const rx = gsap.quickTo(el, "rotationX", { duration: 0.5, ease: "power3.out" });
    const ry = gsap.quickTo(el, "rotationY", { duration: 0.5, ease: "power3.out" });
    const gx = gsap.quickTo(glare, "x", { duration: 0.4, ease: "power3.out" });
    const gy = gsap.quickTo(glare, "y", { duration: 0.4, ease: "power3.out" });
    let box = el.getBoundingClientRect();
    const enter = () => {
      box = el.getBoundingClientRect();
      gsap.to(glare, { opacity: 1, duration: 0.4 });
      gsap.fromTo(sweep, { xPercent: -130 }, { xPercent: 130, duration: 0.9, ease: "power2.inOut" });
      gsap.to(el, { y: -6, duration: 0.5, ease: "power3.out" });
    };
    const move = (e: PointerEvent) => {
      const x = (e.clientX - box.left) / box.width - 0.5;
      const y = (e.clientY - box.top) / box.height - 0.5;
      ry(x * 16);
      rx(-y * 16);
      gx(e.clientX - box.left - box.width);
      gy(e.clientY - box.top - box.width);
    };
    const leave = () => {
      rx(0);
      ry(0);
      gsap.to(glare, { opacity: 0, duration: 0.5 });
      gsap.to(el, { y: 0, duration: 0.6, ease: "power3.out" });
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      gsap.killTweensOf([el, glare, sweep]);
    };
  }), []);

  return (
    <div data-card className="[@media(hover:none)]:transition-transform [@media(hover:none)]:active:-translate-y-2">
      <div
        ref={ref}
        className="glass relative flex h-full flex-col overflow-hidden p-4 shadow-[0_30px_60px_-30px_rgb(20_2_6/0.7)] will-change-transform md:p-6"
      >
        <span data-glare aria-hidden className="pointer-events-none absolute left-0 top-0 size-[200%] rounded-full opacity-0 [background:radial-gradient(closest-side,rgb(255_243_214/0.16),transparent)]" />
        <span
          data-sweep
          aria-hidden
          className="pointer-events-none absolute inset-y-0 -left-1/2 w-full -translate-x-[130%] [background:linear-gradient(100deg,transparent_30%,rgb(255_243_214/0.14)_50%,transparent_70%)]"
        />
        <div className="relative flex items-start justify-between text-cream">
          {icon}
          <span className="font-mono text-[10px] tracking-[0.24em] text-tan">0{i + 1}</span>
        </div>
        <h3 className="relative mt-auto pt-8 font-display text-[clamp(21px,2vw,30px)] uppercase leading-[0.95] text-cream max-[419px]:pt-5 md:pt-14">{title}</h3>
        <p className="relative mt-2 font-serif text-[16px] italic leading-snug text-cream-2/85 md:mt-3 md:text-[20px]">{line}</p>
      </div>
    </div>
  );
}

/** Scene 12: Why DZ. Cream, light header. Four tilting glass cards on a burgundy fluid panel, then the GSM slider. */
export default function WhyDugazi() {
  const root = useRef<HTMLElement>(null);
  const [gsm, setGsm] = useState(180);
  const tween = useRef<gsap.core.Tween | null>(null);
  const stop = nearest(gsm);
  const weightProducts = products.filter((p) => nearest(p.gsm).gsm === stop.gsm);

  const animateTo = (g: number) => {
    tween.current?.kill();
    const o = { v: gsm };
    tween.current = gsap.to(o, { v: g, duration: reducedMotion() ? 0 : 0.5, ease: "power3.out", onUpdate: () => setGsm(Math.round(o.v)) });
  };

  useEffect(() => near(root.current, () => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-card]", {
        y: 50,
        autoAlpha: 0,
        duration: 1.1,
        stagger: 0.08,
        ease: "expo.out",
        clearProps: "transform,opacity,visibility", // never left offset (the cards' text must always show in full)
        scrollTrigger: { trigger: "[data-cards]", start: "top 85%", once: true },
      });
      gsap.from("[data-gsm-in]", {
        y: 30,
        autoAlpha: 0,
        duration: 1,
        stagger: 0.08,
        ease: "power3.out",
        scrollTrigger: { trigger: "[data-gsm]", start: "top 80%", once: true },
      });
    }, root);
    return () => {
      ctx.revert();
      tween.current?.kill();
    };
  }), []);

  return (
    <section ref={root} id="why-dz" data-theme="light" aria-labelledby="why-title" className="cv-flow relative bg-cream-2 pb-24 pt-[clamp(72px,10vw,140px)] text-wine md:pb-36">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading eyebrow="Why DZ" className="text-burgundy">
            <span id="why-title">Why DUGAZI</span>
          </SectionHeading>
          <p className="max-w-[34ch] text-[15px] leading-relaxed text-wine/80 md:pb-4 md:text-[17px]">
            Four promises on every label. No blends, no shortcuts — honestly made things are worth owning.
          </p>
        </div>

        {/* burgundy fluid panel so the glass has something to blur */}
        <div
          data-cards
          className="relative mt-10 rounded-[22px] bg-wine p-3 md:mt-16 md:rounded-[28px] md:p-8"
          style={{
            backgroundImage:
              "radial-gradient(60% 80% at 12% 20%, #800020 0%, transparent 60%), radial-gradient(40% 60% at 70% 90%, rgb(189 164 119 / 0.45) 0%, transparent 70%), radial-gradient(45% 70% at 92% 10%, rgb(255 243 214 / 0.22) 0%, transparent 65%), radial-gradient(50% 60% at 40% 60%, #800020 0%, transparent 70%)",
          }}
        >
          <div className="relative grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-4 md:gap-5">
            {CARDS.map((c, i) => (
              <Card key={c.title} i={i} {...c} />
            ))}
          </div>
        </div>

        {/* GSM slider */}
        <div data-gsm className="mt-16 grid gap-6 md:mt-28 md:grid-cols-[1fr_1.25fr] md:grid-rows-[auto_auto] md:gap-x-14 md:gap-y-0">
          <div className="md:col-start-1 md:row-start-1 md:self-end">
            <p data-gsm-in className="font-mono text-[11px] uppercase tracking-[0.24em] text-burgundy/80">Feel the weight</p>
            <p data-gsm-in className="mt-4 font-display text-[clamp(72px,9vw,150px)] uppercase leading-[0.85] text-burgundy tabular-nums">
              {gsm}
              <span className="ml-3 text-[0.42em] text-wine/70">GSM</span>
            </p>
            <p data-gsm-in className="mt-3 font-serif text-[clamp(22px,2.2vw,32px)] italic text-wine" aria-live="polite">
              {stop.label}
            </p>
          </div>

          <div data-gsm-in className="md:col-start-2 md:row-span-2 md:row-start-1 md:self-center">
            <GsmSwatch k={(gsm - 180) / 100} />
          </div>

          <div className="md:col-start-1 md:row-start-2 md:self-start">
            <div data-gsm-in className="md:mt-10">
              <input
                type="range"
                min={180}
                max={280}
                step={1}
                value={gsm}
                aria-label="Fabric weight in GSM"
                aria-valuetext={`${gsm} GSM, ${stop.label}`}
                data-cursor="Drag"
                onPointerDown={() => tween.current?.kill()}
                onChange={(e) => setGsm(+e.target.value)}
                onPointerUp={(e) => animateTo(nearest(+(e.target as HTMLInputElement).value).gsm)}
                onKeyDown={(e) => {
                  // arrows step between the four weights
                  const dir = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
                  if (!dir) return;
                  e.preventDefault();
                  const i = STOPS.indexOf(stop) + dir;
                  if (STOPS[i]) animateTo(STOPS[i].gsm);
                }}
                className="gsm-range w-full"
                style={{ "--pct": `${pct(gsm)}%` } as CSSProperties}
              />
              <div className="relative mt-3 h-5">
                {STOPS.map((s) => (
                  <button
                    key={s.gsm}
                    type="button"
                    onClick={() => animateTo(s.gsm)}
                    className={`tap absolute top-0 -translate-x-1/2 font-mono text-[11px] tracking-[0.14em] transition-colors first:translate-x-0 last:-translate-x-full ${
                      s.gsm === stop.gsm ? "text-burgundy" : "text-wine/45 hover:text-wine"
                    }`}
                    style={{ left: `${pct(s.gsm)}%` }}
                  >
                    {s.gsm}
                  </button>
                ))}
              </div>
            </div>

            <p data-gsm-in className="mt-8 font-mono text-[10px] uppercase tracking-[0.22em] text-wine/60">At this weight</p>
            <ul data-gsm-in className="mt-3 flex flex-wrap gap-2">
              {weightProducts.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/product/${p.slug}`}
                    className="inline-flex min-h-11 items-center rounded-full px-4 text-[13px] text-wine ring-1 ring-wine/25 transition-colors active:bg-burgundy/15 md:min-h-0 md:px-3 md:py-1.5 hover:bg-burgundy hover:text-cream hover:ring-burgundy"
                  >
                    {p.name} <span className="ml-2 font-mono text-[11px] opacity-60">{p.gsm}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
