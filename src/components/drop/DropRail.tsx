"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Grain from "@/components/Grain";
import RailRow from "@/components/rail/RailRow";
import { useRail } from "@/components/rail/useRail";
import type { RailItem } from "@/lib/rail";

/**
 * /drop: "In this drop". Every RECORD 03 product hangs from a steel rail (same pieces as /shop): real cut-outs where we
 * have studio photos, a "Coming to the rail" card otherwise. Hover = glint, swing, tag; click → product page.
 */
export default function DropRail({ items }: { items: RailItem[] }) {
  const root = useRef<HTMLElement>(null);
  const [per, setPer] = useState(7);
  // the server can't know the width: phones (2 per rail) keep the rails hidden until measured, so nothing jumps
  const [measured, setMeasured] = useState(false);
  const { onHot } = useRail(root, per);

  useLayoutEffect(() => {
    const el = root.current!;
    const fit = () => {
      const w = el.querySelector<HTMLElement>("[data-rails]")!.clientWidth;
      setPer(w < 640 ? 2 : Math.max(3, Math.min(8, Math.floor(w / 170))));
      setMeasured(true);
    };
    fit(); // before the first paint after hydration
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // as in /shop: at most two rails on desktop, rows of two on phones
  const perRail = per <= 2 ? 2 : Math.min(per, Math.max(3, Math.ceil(items.length / 2)));
  const rails = Array.from({ length: Math.ceil(items.length / perRail) }, (_, r) => items.slice(r * perRail, r * perRail + perRail));
  const shot = items.filter((i) => i.img).length;

  return (
    <section ref={root} aria-labelledby="in-drop-title" className="rail rail-wall relative overflow-x-clip pb-20 pt-24 text-cream md:pb-28 md:pt-32">
      <div className="relative flex flex-wrap items-end justify-between gap-x-10 gap-y-4 px-5 md:px-[4vw]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-cream/60">Record 03 · {String(items.length).padStart(2, "0")} pieces</p>
          <h2 id="in-drop-title" className="mt-3 font-display text-[clamp(56px,9vw,150px)] uppercase leading-[0.86]">
            In this drop
          </h2>
        </div>
        <p className="max-w-[30ch] pb-2 font-serif text-[clamp(19px,1.8vw,26px)] italic leading-snug text-cream/85">
          {shot} on the rail now. The rest are on their way to the studio.
        </p>
      </div>
      <div data-rails className={`relative ${measured ? "" : "max-[671px]:invisible"} mx-4 mt-12 md:mx-[4vw] md:mt-16`}>
        {rails.map((rail, r) => (
          <RailRow key={r} items={rail} per={per} onHot={onHot} />
        ))}
      </div>
      <Grain absolute opacity={0.07} />
    </section>
  );
}
