import type { CSSProperties } from "react";
import { formatPrice } from "@/data/products";
import type { RailItem } from "@/lib/rail";
import Piece from "./Piece";

/**
 * One floating steel rail tube on two wires with its pieces hanging from it, name + price under each (/shop, /drop).
 * `per` = pieces per rail width (2 on phones). Pieces carry [data-piece-wrap] + data-flip-id for the shop's Flip.
 */
export default function RailRow({ items, per, onHot }: { items: RailItem[]; per: number; onHot: (el: HTMLElement, on: boolean, dir: number) => void }) {
  return (
    <div
      className="relative mb-[clamp(16px,3vw,40px)]"
      style={{ "--S": per <= 2 ? "clamp(300px, 86vw, 380px)" : "clamp(460px, 34vw, 600px)", "--per": per } as CSSProperties}
    >
      <div aria-hidden className="absolute inset-x-[2%] top-[calc(var(--hook-y,44px)-3px)] z-10">
        <span className="absolute -top-[38px] left-[3%] h-[38px] w-px bg-gradient-to-b from-transparent to-[#b9bec4]/60" />
        <span className="absolute -top-[38px] right-[3%] h-[38px] w-px bg-gradient-to-b from-transparent to-[#b9bec4]/60" />
        <div className="rail-tube" />
      </div>
      <div
        className="relative flex justify-center [--bottom-h:calc(var(--S)*0.6)] [--floor-y:calc(var(--S)*0.88)] [--hook-y:44px] [--pool-w:1.25] [--top-h:calc(var(--S)*0.43)]"
        style={{ height: "var(--S)" }}
      >
        {items.map((it) => (
          <div key={it.id} data-flip-id={it.id} data-piece-wrap className="relative w-[calc(100%/var(--per))] min-w-0">
            {/* painted before the piece: nothing sits above the swaying hanger, so it needs no overlap layers */}
            <p className="pointer-events-none absolute inset-x-0 top-[calc(var(--floor-y)+4px)] text-center">
              <span className="block truncate px-1 text-[11px] font-semibold uppercase tracking-[0.1em] md:text-[12px]">{it.name}</span>
              <span className="mt-0.5 block font-mono text-[10px] text-cream/60 md:text-[11px]">
                {formatPrice(it.price)} · {it.gsm} GSM
              </span>
            </p>
            <Piece item={it} onHot={onHot} className="[--col:100%]" />
          </div>
        ))}
      </div>
    </div>
  );
}
