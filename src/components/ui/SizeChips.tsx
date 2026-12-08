"use client";

import { useState } from "react";

const SIZES = ["S", "M", "L", "XL", "XXL"];

/** Size picker. Sold-out sizes are struck through and disabled. */
export default function SizeChips({
  sizes = SIZES,
  soldOut = [],
  value,
  onChange,
  tone = "dark",
}: {
  sizes?: string[];
  soldOut?: string[];
  value?: string;
  onChange?: (size: string) => void;
  tone?: "dark" | "light";
}) {
  const [own, setOwn] = useState<string>();
  const selected = value ?? own;
  const pick = (s: string) => {
    setOwn(s);
    onChange?.(s);
  };

  const base = tone === "dark" ? "text-cream ring-cream/30 hover:ring-cream" : "text-nero ring-nero/25 hover:ring-burgundy";
  const on = tone === "dark" ? "bg-cream text-burgundy ring-cream" : "bg-burgundy text-cream ring-burgundy";

  return (
    <div role="radiogroup" aria-label="Size" className="flex flex-wrap gap-2">
      {sizes.map((s) => {
        const out = soldOut.includes(s);
        const active = s === selected;
        return (
          <button
            key={s}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={out}
            onClick={() => pick(s)}
            className={`relative h-11 min-w-13 rounded-full px-4 font-mono text-[13px] ring-1 transition-[background-color,color,box-shadow,scale] duration-300 active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 ${active ? on : base}`}
          >
            {s}
            {out && <span aria-hidden className="absolute inset-x-3 top-1/2 h-px -rotate-[24deg] bg-current" />}
          </button>
        );
      })}
    </div>
  );
}
