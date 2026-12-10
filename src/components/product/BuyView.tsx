"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import Grain from "@/components/Grain";
import { lenis } from "@/components/SmoothScroll";
import SizeChips from "@/components/ui/SizeChips";
import { formatPrice } from "@/data/products";
import { flyToBag } from "@/lib/flyToBag";
import type { PieceRef, ProductView } from "@/lib/product";
import { useBag } from "@/store/bag";
import Hanger, { Silhouette } from "./Hanger";

const SIZES = ["S", "M", "L", "XL", "XXL"];
// Sample size chart (inches). Clearly labelled as sample in the drawer: the real chart comes from DUGAZI.
const CHART = {
  top: { cols: ["Chest", "Length", "Shoulder"], rows: [[40, 27, 17], [42, 28, 17.5], [44, 29, 18], [46, 30, 18.5], [48, 31, 19]] },
  oversized: { cols: ["Chest", "Length", "Shoulder"], rows: [[44, 27.5, 20], [46, 28.5, 20.5], [48, 29.5, 21], [50, 30.5, 21.5], [52, 31.5, 22]] },
  bottom: { cols: ["Waist (relaxed)", "Length", "Inseam"], rows: [["28–30", 39, 28], ["30–32", 40, 28.5], ["32–34", 41, 29], ["34–36", 42, 29.5], ["36–38", 43, 30]] },
};

type Item = { slug: string; colour: string; img: string | null; name: string };

/**
 * The buy view (after the flood, on burgundy). Left: the model wearing the piece, dots on his top + bottom with
 * line-cards (₹ + Add). Right: glass panel: name, price, real colours only, size chips (none picked), size guide,
 * quantity, Add to bag (shakes + "Pick a size" until a size is picked), Add full look, Buy now.
 * Phones: the panel is a bottom sheet behind a sticky "Add to bag · ₹" bar.
 */
export default function BuyView({ p }: { p: ProductView }) {
  const [colour, setColour] = useState(p.colour);
  const [size, setSize] = useState<string>();
  const [qty, setQty] = useState(1);
  const [guide, setGuide] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [bar, setBar] = useState(false);
  const [nudge, setNudge] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const root = useRef<HTMLElement>(null);
  const add = useBag((s) => s.add);
  const cw = p.colourways.find((c) => c.colour === colour)!;
  const shown = cw.img ? cw : (p.colourways.find((c) => c.img) ?? cw); // colour without a photo → show one that has
  const model = cw.model ?? p.colourways.find((c) => c.colour === p.colour)!.model;
  const self: PieceRef = { slug: p.slug, name: p.name, colour, price: p.price, gsm: p.gsm, kind: p.kind, img: shown.img };
  const pair = model ? (p.kind === "top" ? model.bottom : model.top) : null;
  const look = model ? (p.kind === "top" ? [self, pair!] : [pair!, self]) : null;

  // phones: the sticky bar shows once the buy view is reached
  useEffect(() => {
    const el = root.current!;
    const io = new IntersectionObserver(([e]) => setBar(e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: "0px 0px -30% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  /** Adds pieces in the picked size; with no size, shakes the chips and says so. */
  const buy = (items: Item[], from: Element | null, msg: string) => {
    if (!size) {
      setNudge((n) => n + 1);
      if (window.innerWidth < 768) setSheet(true);
      return false;
    }
    const r = (from ?? root.current!).getBoundingClientRect();
    items.forEach((it, i) => {
      add({ slug: it.slug, colour: it.colour, size }, qty);
      flyToBag(it.img ?? "/assets/logo/dz-logo.png", r, i * 0.12);
    });
    setToast(`${msg} · size ${size}${qty > 1 ? ` · ×${qty}` : ""}`);
    return true;
  };
  const asItem = (x: PieceRef): Item => ({ slug: x.slug, colour: x.colour, img: x.img, name: x.name });

  const panel = (
    <Panel>
      <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-tan">
        {p.drop} · {p.gsm} GSM · 100% cotton
      </p>
      <h2 className="mt-2 font-display text-[clamp(34px,3.4vw,52px)] uppercase leading-[0.9]">{p.name}</h2>
      <p className="mt-2 font-mono text-[20px] text-cream">{formatPrice(p.price)}</p>

      <div className="mt-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cream/60">
          Colour · <span className="text-cream">{colour}</span>
          {!cw.img && <span className="text-cream/50"> · photo coming soon</span>}
        </p>
        <div role="radiogroup" aria-label="Colour" className="mt-3 flex gap-2.5">
          {p.colourways.map((c) => (
            <button
              key={c.colour}
              type="button"
              role="radio"
              aria-checked={c.colour === colour}
              aria-label={c.colour}
              title={c.colour}
              onClick={() => setColour(c.colour)}
              className={`size-9 rounded-full ring-1 ring-offset-2 ring-offset-[#5a0a1a] transition-[box-shadow] ${c.colour === colour ? "ring-2 ring-cream" : "ring-cream/30 hover:ring-cream/70"}`}
              style={{ background: c.swatch }}
            />
          ))}
        </div>
      </div>

      <div className="mt-6">
        <div className="flex items-baseline justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cream/60">
            Size {size ? <span className="text-cream">· {size}</span> : null}
          </p>
          <button type="button" onClick={() => setGuide(true)} className="font-mono text-[10px] uppercase tracking-[0.22em] text-cream underline decoration-cream/40 underline-offset-4 hover:decoration-cream">
            Size guide
          </button>
        </div>
        <div key={nudge} className={`mt-3 ${nudge ? "pdp-shake" : ""}`}>
          <SizeChips sizes={SIZES} value={size} onChange={setSize} />
        </div>
        <p aria-live="polite" className={`mt-2 h-4 font-mono text-[11px] uppercase tracking-[0.18em] text-[#ffb3a8] transition-opacity ${nudge && !size ? "opacity-100" : "opacity-0"}`}>
          Pick a size
        </p>
      </div>

      <div className="mt-3 flex items-center gap-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cream/60">Qty</p>
        <div className="flex items-center rounded-full ring-1 ring-cream/25">
          <button type="button" aria-label="One less" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid size-10 place-items-center text-lg">
            −
          </button>
          <span aria-live="polite" className="w-6 text-center font-mono text-[14px]">
            {qty}
          </span>
          <button type="button" aria-label="One more" onClick={() => setQty((q) => Math.min(10, q + 1))} className="grid size-10 place-items-center text-lg">
            +
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-2.5">
        <button
          type="button"
          data-add
          aria-disabled={!size}
          onClick={(e) => buy([asItem(self)], e.currentTarget, "Added to bag")}
          className={`h-14 rounded-full font-sans text-[13px] font-semibold uppercase tracking-[0.16em] transition-[background-color,color,opacity] ${size ? "bg-cream text-burgundy hover:bg-cream-2" : "cursor-not-allowed bg-cream/25 text-cream/60"}`}
        >
          Add to bag · {formatPrice(p.price * qty)}
        </button>
        {look && (
          <button
            type="button"
            onClick={(e) => buy(look.map(asItem), e.currentTarget, "Full look added")}
            className="h-14 rounded-full font-sans text-[13px] font-semibold uppercase tracking-[0.16em] text-cream ring-1 ring-cream/50 transition-colors hover:bg-cream/10"
          >
            Add full look · {formatPrice((look[0].price + look[1].price) * qty)}
          </button>
        )}
        <button
          type="button"
          onClick={(e) => buy([asItem(self)], e.currentTarget, "Added · checkout runs on DUGAZI's Shopify")}
          className="h-12 rounded-full font-mono text-[11px] uppercase tracking-[0.22em] text-cream/80 underline decoration-cream/30 underline-offset-4 hover:text-cream"
        >
          Buy now
        </button>
      </div>

      {look && (
        <div className="mt-5 border-t border-cream/15 pt-5">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cream/60">In this look · model {String(model!.n).padStart(2, "0")}</p>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {look.map((x) => (
              <Link key={x.slug} href={`/product/${x.slug}`} data-cursor="View" className="group flex items-center gap-3 rounded-[12px] bg-black/15 p-2 ring-1 ring-cream/10 hover:ring-cream/30">
                {/* eslint-disable-next-line @next/next/no-img-element -- small cut-out tile */}
                {x.img && <img src={x.img} alt="" className="size-12 shrink-0 object-contain" />}
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-semibold uppercase tracking-[0.08em]">{x.name}</span>
                  <span className="block font-mono text-[11px] text-cream/70">{formatPrice(x.price)}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );

  return (
    <section ref={root} id="buy" aria-label={`Buy the ${p.name}`} className="relative z-[1] -mt-px overflow-clip bg-burgundy text-cream">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_55%_at_30%_40%,#9a1530_0%,transparent_70%),radial-gradient(70%_60%_at_80%_100%,var(--color-wine),transparent_70%)]" />
      <div className="relative mx-auto grid max-w-[1600px] gap-8 px-4 pb-24 pt-[clamp(96px,12vh,140px)] md:grid-cols-[1.15fr_0.85fr] md:px-[5vw] lg:gap-14">
        {/* the model + hotspots */}
        <div className="relative flex h-[min(82svh,860px)] items-end justify-center max-md:h-[min(72svh,620px)]">
          <span aria-hidden className="absolute bottom-[2%] left-1/2 h-[6%] w-[46%] -translate-x-1/2 rounded-[50%] bg-black/45 blur-xl" />
          {model ? (
            <div className="relative h-[96%]" style={{ aspectRatio: `${model.w} / ${model.h}` }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- full-body cut-out */}
              <img key={model.src} src={model.src} alt={`Model ${model.n} wearing the ${model.top.name} and ${model.bottom.name}`} className="pdp-fade size-full object-contain drop-shadow-[0_30px_40px_rgb(0_0_0/0.45)]" />
              <Spot x={50} y={30} side="left" piece={model.top} on={(el) => buy([asItem(model.top)], el, "Added to bag")} />
              <Spot x={52} y={62} side="right" piece={model.bottom} on={(el) => buy([asItem(model.bottom)], el, "Added to bag")} />
            </div>
          ) : (
            <div className="relative h-full w-[min(60%,420px)]">
              <span aria-hidden className="absolute left-1/2 top-0 h-[8%] w-px bg-gradient-to-b from-transparent to-[#c9ced5]" />
              <Hanger aspect={200 / 220} kind={p.kind} height={p.kind === "top" ? "min(40svh, 400px)" : "min(54svh, 520px)"} style={{ left: "50%", top: "8%" }}>
                <Silhouette kind={p.kind} fill={cw.swatch} />
              </Hanger>
              <Spot x={50} y={34} side="right" piece={self} on={(el) => buy([asItem(self)], el, "Added to bag")} />
              <p className="absolute inset-x-0 bottom-[6%] text-center font-mono text-[10px] uppercase tracking-[0.24em] text-cream/60">Studio shot coming soon</p>
            </div>
          )}
        </div>

        {/* the panel (desktop) */}
        <div className="hidden md:block">
          <div className="sticky top-[110px]">{panel}</div>
        </div>
      </div>

      {/* phones: sticky bar + bottom sheet */}
      <div className={`fixed inset-x-0 bottom-0 z-[65] p-3 pb-[max(12px,env(safe-area-inset-bottom))] transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] md:hidden ${bar && !sheet ? "translate-y-0" : "translate-y-[120%]"}`}>
        <button
          type="button"
          onClick={(e) => (size ? buy([asItem(self)], e.currentTarget, "Added to bag") : setSheet(true))}
          className="flex h-14 w-full items-center justify-between rounded-full bg-cream px-6 font-sans text-[13px] font-semibold uppercase tracking-[0.14em] text-burgundy shadow-[0_18px_40px_-12px_rgb(0_0_0/0.6)]"
        >
          <span>{size ? `Add to bag · ${size}` : "Add to bag"}</span>
          <span className="font-mono text-[14px]">{formatPrice(p.price * qty)}</span>
        </button>
      </div>
      <Sheet open={sheet} onClose={() => setSheet(false)} label={`${p.name} — size and colour`}>
        {panel}
      </Sheet>

      {/* size guide drawer */}
      <Drawer open={guide} onClose={() => setGuide(false)} title="Size guide">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-tan">Sample measurements · inches</p>
        <p className="mt-2 text-[13px] text-cream/75">The final chart comes from DUGAZI. Preshrunk cotton: what you buy is what stays.</p>
        {(() => {
          const c = CHART[p.kind === "bottom" ? "bottom" : p.fit === "oversized" ? "oversized" : "top"];
          return (
            <table className="mt-5 w-full border-collapse font-mono text-[12px]">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-[0.16em] text-cream/55">
                  <th className="py-2 pr-2 font-normal">Size</th>
                  {c.cols.map((h) => (
                    <th key={h} className="py-2 pr-2 font-normal">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {c.rows.map((r, i) => (
                  <tr key={SIZES[i]} className={`border-t border-cream/10 ${size === SIZES[i] ? "bg-cream/10" : ""}`}>
                    <td className="py-2.5 pr-2 text-cream">{SIZES[i]}</td>
                    {r.map((v, j) => (
                      <td key={j} className="py-2.5 pr-2 text-cream/85">
                        {v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          );
        })()}
        <p className="mt-4 text-[12px] text-cream/60">{p.fit === "oversized" ? "Oversized cut: take your usual size for the drop-shoulder look." : p.kind === "bottom" ? "Relaxed fit with an elastic waist." : "Regular fit: take your usual size."}</p>
      </Drawer>

      {/* toast */}
      <div aria-live="polite" className={`pointer-events-none fixed left-1/2 top-[96px] z-[75] -translate-x-1/2 transition-[opacity,translate] duration-500 ${toast ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0"}`}>
        {toast && <p className="whitespace-nowrap rounded-full bg-cream px-5 py-3 font-mono text-[11px] uppercase tracking-[0.18em] text-burgundy shadow-[0_16px_40px_-10px_rgb(0_0_0/0.5)]">{toast}</p>}
      </div>
      <Grain absolute opacity={0.06} />
    </section>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return <div className="glass rounded-[22px] bg-[rgb(255_243_214/0.07)] p-6 ring-1 ring-cream/15 backdrop-blur-[14px] lg:p-8">{children}</div>;
}

/** Dot on the model → elbow line → burgundy glass card: name, colour, ₹, Add. Always open (it is the buy view). */
function Spot({ x, y, side, piece, on }: { x: number; y: number; side: "left" | "right"; piece: PieceRef; on: (el: Element) => void }) {
  const r = side === "right";
  return (
    <div className="absolute" style={{ left: `${x}%`, top: `${y}%` }}>
      <span aria-hidden className="absolute size-9 -translate-x-1/2 -translate-y-1/2">
        <span className="hotspot-pulse absolute inset-1.5 rounded-full border border-cream" />
        <span className="absolute inset-3 rounded-full bg-cream shadow-[0_0_0_4px_rgb(255_243_214/0.18)]" />
      </span>
      <svg aria-hidden width="120" height="40" viewBox="0 0 120 40" preserveAspectRatio="none" className="pdp-line pointer-events-none absolute bottom-0 overflow-visible max-md:w-[28px]" style={{ [r ? "left" : "right"]: 0 } as CSSProperties}>
        <path d={r ? "M0 40L30 1H120" : "M120 40L90 1H0"} fill="none" stroke="var(--color-cream)" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
      </svg>
      <div
        className={`absolute -top-[40px] w-max max-w-[min(15rem,40vw)] -translate-y-1/2 rounded-[14px] bg-[rgb(90_8_24/0.72)] px-4 py-3 shadow-[0_18px_40px_-12px_rgb(0_0_0/0.6)] ring-1 ring-cream/20 backdrop-blur-[10px] max-md:px-3 max-md:py-2.5 ${r ? "left-[126px] max-md:left-[32px]" : "right-[126px] max-md:right-[32px]"}`}
      >
        <Link href={`/product/${piece.slug}`} data-cursor="View" className="block text-[12px] font-semibold uppercase leading-tight tracking-[0.1em] hover:underline max-md:text-[11px]">
          {piece.name}
        </Link>
        <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-cream/60">{piece.colour}</p>
        <div className="mt-2 flex items-center justify-between gap-4">
          <span className="font-mono text-[14px]">{formatPrice(piece.price)}</span>
          <button type="button" onClick={(e) => on(e.currentTarget)} className="rounded-full bg-cream px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-burgundy hover:bg-cream-2">
            Add +
          </button>
        </div>
      </div>
    </div>
  );
}

function Sheet({ open, onClose, label, children }: { open: boolean; onClose: () => void; label: string; children: ReactNode }) {
  useLock(open);
  return (
    <div className={`fixed inset-0 z-[70] md:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <button type="button" aria-label="Close" tabIndex={open ? 0 : -1} onClick={onClose} className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />
      <div
        role="dialog"
        aria-label={label}
        data-lenis-prevent
        className={`absolute inset-x-0 bottom-0 max-h-[88svh] overflow-y-auto rounded-t-[24px] bg-[#5c0b1c] px-3 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${open ? "translate-y-0" : "translate-y-full"}`}
      >
        <span aria-hidden className="mx-auto mb-3 block h-1 w-10 rounded-full bg-cream/30" />
        {open && children}
      </div>
    </div>
  );
}

function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useLock(open);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  return (
    <div className={`fixed inset-0 z-[80] ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <button type="button" aria-label="Close size guide" tabIndex={open ? 0 : -1} onClick={onClose} className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`} />
      <div
        role="dialog"
        aria-label={title}
        data-lenis-prevent
        className={`absolute bg-nero p-6 text-cream ring-1 ring-cream/10 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] max-md:inset-x-0 max-md:bottom-0 max-md:rounded-t-[24px] md:inset-y-0 md:right-0 md:w-[440px] md:p-10 ${open ? "translate-x-0 translate-y-0" : "max-md:translate-y-full md:translate-x-full"}`}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[40px] uppercase leading-none">{title}</h3>
          <button type="button" onClick={onClose} tabIndex={open ? 0 : -1} aria-label="Close" className="grid size-10 place-items-center rounded-full ring-1 ring-cream/30">
            ✕
          </button>
        </div>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

/** Stop the page scrolling (Lenis + native) while a sheet / drawer is open. */
function useLock(on: boolean) {
  useEffect(() => {
    if (!on) return;
    const html = document.documentElement;
    lenis?.stop();
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = "";
      lenis?.start();
    };
  }, [on]);
}
