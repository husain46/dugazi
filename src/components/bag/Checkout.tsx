"use client";

import { useRef, useState, type ReactNode } from "react";
import Logo from "@/components/ui/Logo";
import { formatPrice } from "@/data/products";
import type { RailItem } from "@/lib/rail";
import { layer, useDialog } from "@/lib/useDialog";
import { useBag, usePanel, useSubtotal } from "@/store/bag";
import { PieceImage, PriceTicker } from "./PieceImage";

const ease = "ease-[cubic-bezier(.2,.9,.1,1)] motion-reduce:transition-none";
/** Rise-in for the checkout's parts; `after` staggers them (ms after the screen opens, none on close). */
const rise = (open: boolean) => `transition-[opacity,translate] duration-[900ms] ${ease} ${open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`;
const after = (open: boolean, ms: number) => ({ transitionDelay: open ? `${ms}ms` : "0ms" });

const STEPS: { label: string; note: string; icon: ReactNode }[] = [
  { label: "Your bag", note: "Picked on dugazi.com", icon: <path d="M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8" /> },
  { label: "Shopify checkout", note: "Paid securely", icon: <path d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13zM12 14.5v2.5" /> },
  { label: "Shiprocket", note: "Ships free", icon: <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.6 1.6 0 1 0 0-.1M17 19a1.6 1.6 0 1 0 0-.1" /> },
];

/**
 * Demo checkout: the bag summary and the hand-off to DUGAZI's Shopify. A thread runs bag → Shopify → Shiprocket.
 * No payment form on purpose: the live site sends this bag to Shopify's own checkout.
 */
export default function Checkout({ catalog }: { catalog: RailItem[] }) {
  const open = usePanel((s) => s.panel === "checkout");
  const close = usePanel((s) => s.close);
  const items = useBag((s) => s.items);
  const subtotal = useSubtotal();
  const [mounted, setMounted] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  if (open && !mounted) setMounted(true);
  useDialog(root, open, close);
  const find = (slug: string, colour: string) => catalog.find((c) => c.slug === slug && c.colour === colour)!;

  return (
    <div className="fixed inset-0 z-[58]" style={layer(open, 600)} inert={!open}>
      <div
        ref={root}
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        tabIndex={-1}
        data-lenis-prevent
        className={`absolute inset-0 overflow-y-auto overscroll-contain bg-[radial-gradient(70%_65%_at_28%_38%,#6a0c20_0%,#2a070e_55%,var(--color-nero)_100%)] text-cream outline-none transition-opacity duration-[600ms] motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`}
      >
        <div aria-hidden className="pointer-events-none absolute left-[28%] top-[38%] size-[70vmin] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_214_160/0.13),transparent)]" />

        <div className="relative mx-auto flex min-h-full max-w-[1240px] flex-col px-5 pb-10 pt-5 md:px-10 md:pt-7">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-3">
              <Logo className="size-9" />
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-cream/60">Checkout · demo</span>
            </span>
            <button
              type="button"
              onClick={() => usePanel.getState().open("bag")}
              className="flex h-11 items-center gap-2 rounded-full px-4 font-mono text-[10.5px] uppercase tracking-[0.18em] ring-1 ring-cream/25 transition-colors hover:bg-cream hover:text-burgundy"
            >
              <svg aria-hidden width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M13 7H1M6 2L1 7l5 5" />
              </svg>
              Back to bag
            </button>
          </div>

          {mounted && (
            <div className="grid flex-1 grid-cols-1 items-center gap-10 py-10 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:gap-16 md:py-12">
              <div>
                <p style={after(open, 150)} className={`${rise(open)} font-mono text-[10.5px] uppercase tracking-[0.26em] text-tan`}>
                  {items.reduce((n, x) => n + x.qty, 0)} pieces · 100% combed cotton
                </p>
                <h2 id="checkout-title" className="mt-4 font-display text-[clamp(64px,10vw,150px)] uppercase leading-[0.86]">
                  {["Almost", "yours."].map((w, i) => (
                    <span key={w} className="block overflow-hidden pb-[0.04em]">
                      <span
                        className={`block transition-transform duration-[1000ms] ${ease} ${open ? "translate-y-0" : "translate-y-[105%]"}`}
                        style={after(open, 200 + i * 110)}
                      >
                        {w}
                      </span>
                    </span>
                  ))}
                </h2>
                <p style={after(open, 480)} className={`${rise(open)} mt-6 max-w-[30ch] font-serif text-[clamp(22px,2.2vw,30px)] italic leading-[1.2] text-cream/90`}>
                  Checkout runs securely on DUGAZI&apos;s Shopify — payments and Shiprocket stay the same.
                </p>
                <Handoff open={open} />
              </div>

              <div style={after(open, 350)} className={`${rise(open)} glass p-5! md:p-7!`}>
                <div className="flex items-baseline justify-between">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-cream/60">Order summary</p>
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-tan">Free shipping</p>
                </div>
                {items.length ? (
                  <ul className="mt-4 max-h-[min(44vh,340px)] divide-y divide-cream/10 overflow-y-auto pr-1">
                    {items.map((it) => {
                      const p = find(it.slug, it.colour);
                      return (
                        <li key={`${it.slug}:${it.colour}:${it.size}`} className="flex items-center gap-3.5 py-3">
                          <PieceImage item={p} sizes="56px" className="h-[68px] w-[54px]" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12.5px] font-semibold uppercase tracking-[0.06em]">{p.name}</p>
                            <p className="mt-0.5 font-mono text-[10px] uppercase leading-snug tracking-[0.12em] text-cream/60">
                              {it.colour} · Size {it.size} · ×{it.qty}
                            </p>
                          </div>
                          <span className="font-mono text-[13px]">{formatPrice(p.price * it.qty)}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-6 font-serif text-2xl italic">Your bag is empty.</p>
                )}
                <dl className="mt-3 space-y-2 border-t border-cream/14 pt-4 font-mono text-[12px]">
                  <div className="flex justify-between text-cream/70">
                    <dt>Subtotal</dt>
                    <dd>{formatPrice(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between text-cream/70">
                    <dt>Shipping</dt>
                    <dd>Free</dd>
                  </div>
                  <div className="flex items-baseline justify-between pt-2 text-cream">
                    <dt className="uppercase tracking-[0.2em]">Total</dt>
                    <dd>
                      <PriceTicker value={subtotal} className="text-[24px]" />
                    </dd>
                  </div>
                </dl>
                <div className="mt-5 rounded-[14px] bg-cream/[0.06] px-4 py-3 text-[12px] leading-relaxed text-cream/70">
                  <span className="font-semibold text-cream">This is a demo.</span> On the live site this bag goes straight to DUGAZI&apos;s Shopify checkout. Nothing is charged here.
                </div>
                <button
                  type="button"
                  onClick={close}
                  className="mt-5 flex h-13 w-full items-center justify-center rounded-full bg-cream text-[12.5px] font-semibold uppercase tracking-[0.18em] text-burgundy transition-transform active:scale-[0.98]"
                >
                  Keep shopping
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Bag → Shopify → Shiprocket: nodes light up in turn while a cream thread draws between them, then a stitch runs along it. */
function Handoff({ open }: { open: boolean }) {
  return (
    <ol className="mt-10 grid max-w-[560px] grid-cols-3" aria-label="How checkout works">
      {STEPS.map((s, i) => {
        const d = 700 + i * 650;
        return (
          <li key={s.label} className="relative flex flex-col items-center text-center">
            {i < STEPS.length - 1 && (
              <span aria-hidden className="absolute left-[calc(50%+34px)] top-[27px] h-px w-[calc(100%-68px)] overflow-hidden bg-cream/15">
                <span
                  className={`absolute inset-0 origin-left bg-cream transition-transform duration-[600ms] ease-in-out motion-reduce:transition-none ${open ? "scale-x-100" : "scale-x-0"}`}
                  style={after(open, d + 250)}
                />
                {open && <span className="checkout-stitch absolute inset-0 bg-[linear-gradient(90deg,transparent_35%,var(--color-tan)_50%,transparent_65%)]" style={{ animationDelay: `${d + 900}ms` }} />}
              </span>
            )}
            <span
              className={`relative grid size-14 place-items-center rounded-full ring-1 transition-[background-color,color,box-shadow,scale] duration-500 motion-reduce:transition-none ${open ? "scale-100 bg-cream text-burgundy ring-cream shadow-[0_0_40px_-6px_rgb(255_243_214/0.55)]" : "scale-90 text-cream/50 ring-cream/25"}`}
              style={after(open, d)}
            >
              <svg aria-hidden viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                {s.icon}
              </svg>
            </span>
            <span className="mt-3 text-[11px] font-semibold uppercase tracking-[0.12em] md:text-[12px]">{s.label}</span>
            <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.16em] text-cream/55 md:text-[10px]">{s.note}</span>
          </li>
        );
      })}
    </ol>
  );
}
