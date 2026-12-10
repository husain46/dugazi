"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Grain from "@/components/Grain";
import SectionHeading from "@/components/ui/SectionHeading";
import { lowEnd, reducedMotion } from "@/lib/motion";
import { near } from "@/lib/near";

gsap.registerPlugin(ScrollTrigger);

type Spark = { x: number; y: number; vx: number; vy: number; life: number; age: number; size: number };

/**
 * Orange sparks drifting up off a grinder below the frame (2D canvas, additive). The only place on /about where orange
 * is allowed. Ticks only while on screen; reduced motion / low-end: a few still embers, drawn once.
 */
function Sparks() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => near(canvas.current, () => {
    const cv = canvas.current!;
    const ctx = cv.getContext("2d")!;
    const still = reducedMotion() || lowEnd();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;
    const N = window.innerWidth < 768 ? 55 : 130;
    const sparks: Spark[] = [];
    const spawn = (s: Partial<Spark> = {}): Spark => {
      // from two hot points near the bottom: a wide drift, then turbulence + a little gravity fight
      const src = Math.random() < 0.6 ? 0.72 : 0.3;
      return {
        x: (src + (Math.random() - 0.5) * 0.1) * w,
        y: h + 10,
        vx: (Math.random() - 0.5) * 120,
        vy: -(90 + Math.random() * 260),
        life: 1.6 + Math.random() * 2.8,
        age: 0,
        size: 0.6 + Math.random() * 1.4,
        ...s,
      };
    };
    const resize = () => {
      w = cv.clientWidth;
      h = cv.clientHeight;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    // sparks are batched into a few heat buckets: one stroke() per bucket, not one per spark
    const BUCKETS = 6;
    const paths = Array.from({ length: BUCKETS }, () => new Path2D());
    const draw = (dt: number) => {
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      ctx.lineWidth = 1.4;
      for (let b = 0; b < BUCKETS; b++) paths[b] = new Path2D();
      for (const s of sparks) {
        s.age += dt;
        if (s.age > s.life) Object.assign(s, spawn());
        s.vx += Math.sin(s.y * 0.012 + s.age * 3) * 30 * dt;
        s.vy += 40 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const k = (1 - s.age / s.life) * Math.min(1, s.age * 6);
        // a short streak along the motion, in its heat bucket
        const p = paths[Math.min(BUCKETS - 1, Math.floor(k * BUCKETS))];
        p.moveTo(s.x, s.y);
        p.lineTo(s.x - s.vx * 0.035 * s.size, s.y - s.vy * 0.035 * s.size);
      }
      // hot white-orange → ember red as it cools
      for (let b = 0; b < BUCKETS; b++) {
        const k = (b + 0.5) / BUCKETS;
        ctx.strokeStyle = `rgba(255,${Math.round(90 + 140 * k)},${Math.round(40 * k)},${k.toFixed(3)})`;
        ctx.stroke(paths[b]);
      }
    };

    resize();
    for (let i = 0; i < N; i++) {
      const s = spawn();
      s.age = Math.random() * s.life;
      s.y = h * (0.15 + Math.random() * 0.85);
      sparks.push(s);
    }
    if (still) {
      draw(0);
      return;
    }
    let last = 0;
    const tick = () => {
      const now = performance.now();
      draw(last ? Math.min(now - last, 50) / 1000 : 0);
      last = now;
    };
    const io = new IntersectionObserver(([e]) => {
      last = 0;
      if (e.isIntersecting) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    });
    io.observe(cv);
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    return () => {
      io.disconnect();
      ro.disconnect();
      gsap.ticker.remove(tick);
    };
  }), []);
  return <canvas ref={canvas} data-near aria-hidden className="will-change-transform absolute inset-x-0 -bottom-[10%] h-[120%] w-full" />;
}

/** About 2: the workshop. Dark brushed steel, a warm lamp, sparks drifting up; three layers at three scroll speeds. */
export default function Workshop() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => near(root.current, () => {
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      const st = { trigger: root.current, start: "top bottom", end: "bottom top", scrub: true };
      gsap.fromTo("[data-far]", { yPercent: -18 }, { yPercent: 18, ease: "none", scrollTrigger: st });
      gsap.fromTo("[data-mid]", { yPercent: 14 }, { yPercent: -14, ease: "none", scrollTrigger: st });
      gsap.fromTo("[data-near]", { yPercent: 10 }, { yPercent: -22, ease: "none", scrollTrigger: st });
    }, root);
    return () => ctx.revert();
  }), []);

  return (
    <section ref={root} aria-labelledby="workshop-title" className="workshop relative min-h-[120svh] overflow-hidden bg-nero text-cream">
      {/* brushed steel + one warm lamp from above */}
      <div aria-hidden className="steel-wall absolute inset-0" />
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(55%_45%_at_62%_0%,rgb(255_170_90/0.22),transparent_70%),radial-gradient(80%_60%_at_50%_110%,rgb(255_110_40/0.16),transparent_70%)]" />

      {/* far: the word, outlined, slowest */}
      <p data-far aria-hidden className="will-change-transform absolute inset-x-0 top-[14%] select-none text-center font-display text-[24vw] uppercase leading-none text-transparent [-webkit-text-stroke:1px_rgb(255_243_214/0.08)]">
        Workshop
      </p>
      {/* mid: a riveted steel plate */}
      <div data-mid aria-hidden className="steel-plate will-change-transform absolute right-[6%] top-[30%] hidden h-[46%] w-[30%] rounded-[6px] md:block">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="steel-rivet absolute size-3 rounded-full" style={{ [i < 2 ? "top" : "bottom"]: 14, [i % 2 ? "right" : "left"]: 14 }} />
        ))}
      </div>
      {/* near: sparks */}
      <Sparks />

      <div className="relative mx-auto flex min-h-[120svh] max-w-[1400px] flex-col justify-center px-5 py-28 md:px-10">
        <SectionHeading eyebrow="02 — The workshop" className="max-w-[min(100%,980px)] [&_h2]:text-[clamp(52px,7.4vw,124px)]">
          <span id="workshop-title">It started in my father&apos;s workshop.</span>
        </SectionHeading>
        <p className="mt-8 max-w-[26ch] font-serif text-[clamp(26px,3.2vw,48px)] italic leading-[1.1] text-cream">
          Honestly made things are worth owning.
        </p>
        <p className="mt-6 max-w-[44ch] text-[15px] leading-relaxed text-cream/70 md:text-[17px]">
          Steel, sparks and patience. Umang grew up watching things get made properly, once, to last. DUGAZI makes clothes the same way.
        </p>
      </div>
      <Grain absolute opacity={0.08} />
    </section>
  );
}
