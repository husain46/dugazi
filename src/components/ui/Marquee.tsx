"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { reducedMotion } from "@/lib/motion";
import { near } from "@/lib/near";

gsap.registerPlugin(ScrollTrigger);

/**
 * Infinite marquee that speeds up with scroll velocity and flips direction with scroll direction.
 * `speed` = px per second at rest. Static row for reduced motion.
 */
export default function Marquee({
  items,
  speed = 60,
  className = "",
}: {
  items: string[];
  speed?: number;
  className?: string;
}) {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => near(track.current, () => {
    const el = track.current;
    if (!el || reducedMotion()) return;

    let x = 0;
    let dir = -1;
    let boost = 0;
    const setX = gsap.quickSetter(el, "x", "px");
    let half = 0;
    const tick = (_t: number, dt: number) => {
      boost *= 0.93; // ease back to resting speed
      x += dir * speed * (1 + boost) * (dt / 1000);
      x = gsap.utils.wrap(-half, 0, x);
      setX(x);
    };
    // only ticks while on screen
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom top",
      onToggle: (self) => {
        gsap.ticker.remove(tick);
        if (!self.isActive) return;
        half = el.scrollWidth / 2;
        gsap.ticker.add(tick);
      },
      onUpdate: (self) => {
        dir = self.direction === 1 ? -1 : 1;
        boost = Math.min(Math.abs(self.getVelocity()) / 220, 9);
      },
    });
    return () => {
      gsap.ticker.remove(tick);
      st.kill();
    };
  }), [speed]);

  const row = (hidden?: boolean) => (
    <div aria-hidden={hidden} className="flex shrink-0 items-center">
      {items.map((t, i) => (
        <span key={i} className="flex items-center">
          <span className="px-[0.45em]">{t}</span>
          <span aria-hidden className="text-[0.4em] opacity-60">✦</span>
        </span>
      ))}
    </div>
  );

  return (
    <div className={`overflow-hidden whitespace-nowrap ${className}`}>
      <div ref={track} className="flex w-max will-change-transform">
        {row()}
        {row(true)}
      </div>
    </div>
  );
}
