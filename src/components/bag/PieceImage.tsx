"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "gsap";
import Logo from "@/components/ui/Logo";
import { formatPrice } from "@/data/products";
import type { RailItem } from "@/lib/rail";
import { reducedMotion } from "@/lib/motion";

/** Garment cut-out on a lit burgundy tile, or the "Coming to the rail" mini card when there's no photo yet. */
export function PieceImage({ item, sizes, className = "", full = false }: { item: RailItem; sizes: string; className?: string; full?: boolean }) {
  return (
    <span data-morph className={`relative block shrink-0 overflow-hidden rounded-[12px] ${className}`}>
      {item.img ? (
        <>
          <span aria-hidden className="absolute inset-0 bg-[radial-gradient(85%_70%_at_50%_28%,#9c1733_0%,#5c0b1c_62%,#3a0711_100%)]" />
          <span aria-hidden className="absolute inset-x-[18%] bottom-[7%] h-[8%] rounded-[50%] bg-black/35 blur-[6px]" />
          <Image src={item.img} alt={`${item.name}, ${item.colour}`} fill sizes={sizes} className="object-contain p-[9%] drop-shadow-[0_10px_14px_rgb(20_0_6/0.45)]" />
        </>
      ) : (
        <span className="glass absolute inset-0 flex flex-col items-center justify-center gap-1.5 rounded-[12px]! bg-burgundy/50! px-1.5 text-center">
          <Logo className={full ? "size-9 opacity-80" : "size-6 opacity-75"} />
          <span className={`font-mono uppercase text-cream/60 ${full ? "text-[9px] tracking-[0.22em]" : "text-[7px] leading-tight tracking-[0.16em]"}`}>
            Coming to{full ? " " : <br />}the rail
          </span>
          {full && <span className="mt-1 font-mono text-[10px] text-cream/80">{item.gsm} GSM</span>}
        </span>
      )}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[12px] ring-1 ring-inset ring-cream/12" />
    </span>
  );
}

/** ₹ amount that counts to its new value (instant for reduced motion). Text is written directly, never by React. */
export function PriceTicker({ value, className }: { value: number; className?: string }) {
  const el = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  useLayoutEffect(() => void (el.current!.textContent = formatPrice(shown.current)), []);
  useEffect(() => {
    const from = shown.current;
    shown.current = value;
    const node = el.current!;
    if (from === value || reducedMotion()) return void (node.textContent = formatPrice(value));
    const o = { v: from };
    const t = gsap.to(o, { v: value, duration: 0.7, ease: "power3.out", onUpdate: () => void (node.textContent = formatPrice(Math.round(o.v))) });
    return () => {
      t.kill();
      node.textContent = formatPrice(value);
    };
  }, [value]);
  return <span ref={el} className={className} aria-live="polite" />;
}
