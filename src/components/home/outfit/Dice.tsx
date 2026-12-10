"use client";

import { useRef, useState } from "react";
import { gsap } from "gsap";
import { reducedMotion } from "@/lib/motion";

// pip positions (12×12 grid inside the die) for faces 1..6
const PIPS: [number, number][][] = [
  [[12, 12]],
  [[7.5, 7.5], [16.5, 16.5]],
  [[7.5, 7.5], [12, 12], [16.5, 16.5]],
  [[7.5, 7.5], [16.5, 7.5], [7.5, 16.5], [16.5, 16.5]],
  [[7.5, 7.5], [16.5, 7.5], [12, 12], [7.5, 16.5], [16.5, 16.5]],
  [[7.5, 7], [16.5, 7], [7.5, 12], [16.5, 12], [7.5, 17], [16.5, 17]],
];

/** SVG die: rolls (spin + tumbling faces) and calls onRoll mid-roll. Reduced motion: instant. */
export default function Dice({ onRoll }: { onRoll: () => void }) {
  const icon = useRef<SVGSVGElement>(null);
  const [face, setFace] = useState(5);
  const rolling = useRef(false);

  const roll = () => {
    if (rolling.current) return;
    if (reducedMotion()) {
      setFace(1 + Math.floor(Math.random() * 6));
      onRoll();
      return;
    }
    rolling.current = true;
    const tl = gsap.timeline({ onComplete: () => void (rolling.current = false) });
    tl.fromTo(icon.current, { rotation: 0 }, { rotation: 540, duration: 0.75, ease: "power3.out" }, 0)
      .to(icon.current, { scale: 0.78, duration: 0.14, ease: "power2.out" }, 0)
      .to(icon.current, { scale: 1, duration: 0.55, ease: "back.out(3)" }, 0.16)
      .call(onRoll, [], 0.28);
    for (let i = 0; i < 5; i++) tl.call(() => setFace((f) => 1 + ((f + 1 + Math.floor(Math.random() * 4)) % 6)), [], i * 0.09);
  };

  return (
    <button
      type="button"
      onClick={roll}
      aria-label="Random outfit"
      title="Random outfit"
      className="grid size-11 shrink-0 place-items-center rounded-full bg-wine/50 text-cream ring-1 ring-cream/15 outline-none transition-colors hover:bg-cream hover:text-burgundy focus-visible:ring-2 focus-visible:ring-cream"
    >
      <svg ref={icon} viewBox="0 0 24 24" aria-hidden className="size-6">
        <rect x="3" y="3" width="18" height="18" rx="4.5" className="fill-none stroke-current" strokeWidth="1.6" />
        {PIPS[face - 1].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" className="fill-current" />
        ))}
      </svg>
    </button>
  );
}
