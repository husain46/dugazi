"use client";

import { useState } from "react";
import Hotspot from "@/components/ui/Hotspot";
import { formatPrice } from "@/data/products";

const RISE = 28; // px the elbow climbs

/**
 * Hotspot dot → elbow line draws out → burgundy card with name + price.
 * Place inside a `relative` box; x/y are percentages. Opens on hover/tap, or control with `open`.
 */
export default function LineCard({
  x,
  y,
  name,
  price,
  meta,
  side = "right",
  run = 48,
  open,
}: {
  x: number;
  y: number;
  name: string;
  price: number;
  meta?: string;
  side?: "left" | "right";
  /** px of horizontal line after the elbow */
  run?: number;
  open?: boolean;
}) {
  const [own, setOwn] = useState(false);
  const shown = open ?? own;
  const dir = side === "right" ? 1 : -1;
  const w = RISE + run;

  return (
    <div className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
      <svg
        aria-hidden
        width={w}
        height={RISE + 2}
        className="pointer-events-none absolute bottom-0 overflow-visible"
        style={{ [side === "right" ? "left" : "right"]: 0 }}
      >
        <path
          d={side === "right" ? `M0 ${RISE + 1}L${RISE} 1H${w}` : `M${w} ${RISE + 1}L${run} 1H0`}
          fill="none"
          stroke="var(--color-cream)"
          strokeWidth="1.25"
          pathLength={1}
          strokeDasharray="1"
          className="transition-[stroke-dashoffset] duration-500 ease-out"
          style={{ strokeDashoffset: shown ? 0 : 1, transitionDelay: shown ? "0ms" : "150ms" }}
        />
      </svg>
      <div
        className="pointer-events-none absolute w-max max-w-[min(15rem,44vw)] rounded-xl bg-burgundy px-4 py-3 text-cream shadow-[0_18px_40px_-12px_rgb(0_0_0/0.6)] ring-1 ring-cream/15 transition-[opacity,translate] duration-400 ease-out"
        style={{
          top: -RISE,
          [side === "right" ? "left" : "right"]: w + 6,
          translate: `${shown ? 0 : -10 * dir}px -50%`,
          opacity: shown ? 1 : 0,
          transitionDelay: shown ? "350ms" : "0ms",
        }}
      >
        <p className="font-sans text-[12px] font-semibold uppercase tracking-[0.12em]">{name}</p>
        <p className="mt-1 flex items-baseline gap-3 font-mono text-[13px]">
          <span>{formatPrice(price)}</span>
          {meta && <span className="text-[10px] uppercase tracking-[0.16em] text-cream/60">{meta}</span>}
        </p>
      </div>
      <div className="absolute -translate-x-1/2 -translate-y-1/2">
        <Hotspot label={`${name}, ${formatPrice(price)}`} active={shown} onHover={setOwn} onClick={(e) => (e.nativeEvent as PointerEvent).pointerType !== "mouse" && setOwn((v) => !v)} />
      </div>
    </div>
  );
}
