"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import Logo from "@/components/ui/Logo";
import { formatPrice, looks, type LookItem } from "@/data/products";
import type { RailItem } from "@/lib/rail";
import { reducedMotion } from "@/lib/motion";
import { play } from "@/lib/sound";
import { layer, useDialog } from "@/lib/useDialog";
import { MAX_QTY, SIZES, useBag, useBagCount, usePanel, useSubtotal, type BagItem } from "@/store/bag";
import { PieceImage, PriceTicker } from "./PieceImage";

gsap.registerPlugin(Flip);

const keyOf = (x: LookItem) => `${x.slug}:${x.colour}`;
const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The bag. Right-hand burgundy glass drawer (full-height sheet on phones). Also owns bag hydration and closes any
 * overlay on navigation.
 */
export default function BagDrawer({ catalog }: { catalog: RailItem[] }) {
  const open = usePanel((s) => s.panel === "bag");
  const close = usePanel((s) => s.close);
  const items = useBag((s) => s.items);
  const count = useBagCount();
  const subtotal = useSubtotal();
  const [mounted, setMounted] = useState(false); // contents (and their images) mount on first open
  const [undo, setUndo] = useState<{ item: BagItem; at: number; id: number } | null>(null);
  const root = useRef<HTMLElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const flip = useRef<Flip.FlipState | null>(null);
  const undoId = useRef(0);
  const pathname = usePathname();
  if (open && !mounted) setMounted(true);
  useDialog(root, open, close);

  useEffect(() => void useBag.persist.rehydrate(), []);
  useEffect(() => usePanel.getState().close(), [pathname]);
  useEffect(() => {
    if (!undo) return;
    const t = setTimeout(() => setUndo(null), 4000);
    return () => clearTimeout(t);
  }, [undo]);

  // removed row: the rest slide up into place (transform only)
  useLayoutEffect(() => {
    if (!flip.current) return;
    Flip.from(flip.current, { duration: 0.45, ease: "power3.out" });
    flip.current = null;
  }, [items]);

  const find = (x: LookItem) => catalog.find((c) => c.slug === x.slug && c.colour === x.colour)!;
  const removeAt = (i: number) => {
    if (list.current && !reducedMotion()) flip.current = Flip.getState(list.current.querySelectorAll("[data-row]"));
    const item = useBag.getState().remove(i);
    if (item) setUndo({ item, at: i, id: ++undoId.current });
  };

  // complete the look: the other piece of a walk-up look that's in the bag, in the same size
  const suggest = (() => {
    for (const it of items)
      for (const l of looks) {
        const mine = [l.top, l.bottom].find((p) => keyOf(p) === keyOf(it));
        if (!mine) continue;
        const other = mine === l.top ? l.bottom : l.top;
        if (!items.some((x) => keyOf(x) === keyOf(other))) return { piece: find(other), size: it.size, look: l.model };
      }
    return null;
  })();

  return (
    <div className="fixed inset-0 z-[58]" style={layer(open, 650)} inert={!open}>
      <div
        aria-hidden
        onClick={close}
        className={`absolute inset-0 bg-[rgb(20_3_8/0.58)] transition-opacity duration-500 motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`}
      />
      <aside
        ref={root}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bag-title"
        tabIndex={-1}
        className={`absolute flex flex-col overflow-hidden border border-cream/16 bg-[linear-gradient(165deg,rgb(134_6_38),rgb(84_9_24)_60%,rgb(58_6_17))] text-cream shadow-[-30px_0_80px_-30px_rgb(0_0_0/0.7)] outline-none transition-transform duration-[650ms] ease-[cubic-bezier(.2,.9,.1,1)] motion-reduce:transition-none max-md:inset-x-0 max-md:bottom-0 max-md:top-2 max-md:rounded-t-[22px] md:inset-y-3 md:right-3 md:w-[440px] md:rounded-[22px] md:bg-[linear-gradient(165deg,rgb(134_6_38/0.86),rgb(84_9_24/0.9)_60%,rgb(58_6_17/0.93))] md:backdrop-blur-[14px] ${
          open ? "translate-x-0 translate-y-0" : "max-md:translate-y-full md:translate-x-[calc(100%+24px)]"
        }`}
      >
        <span aria-hidden className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-cream/25 md:hidden" />
        <header className="flex items-start justify-between px-5 pb-4 pt-6 md:px-6 md:pt-7">
          <div>
            <h2 id="bag-title" className="font-display text-[42px] uppercase leading-[0.9] tracking-[0.01em]">
              Your bag
            </h2>
            <p className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.22em] text-cream/60">
              {pad(count)} {count === 1 ? "piece" : "pieces"} · 100% cotton
            </p>
          </div>
          <button type="button" onClick={close} aria-label="Close bag" className="-mr-2 grid size-11 place-items-center rounded-full ring-1 ring-cream/20 transition-colors hover:bg-cream hover:text-burgundy">
            <svg aria-hidden width="13" height="13" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.4">
              <path d="M1 1l10 10M11 1L1 11" />
            </svg>
          </button>
        </header>

        {mounted && (
          <>
            <Shipping open={open} />
            <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-2 md:px-6">
              {items.length ? (
                <>
                  <ul ref={list} className="divide-y divide-cream/10">
                    {items.map((it, i) => (
                      <Row key={`${keyOf(it)}:${it.size}`} item={it} piece={find(it)} i={i} open={open} onRemove={() => removeAt(i)} />
                    ))}
                  </ul>
                  {suggest && <CompleteLook {...suggest} />}
                  <Link
                    href="/#dz-circle"
                    onClick={close}
                    className="mt-5 flex items-center gap-3 rounded-[14px] border border-dashed border-tan/45 px-4 py-3 text-[12.5px] leading-snug text-cream/80 transition-colors duration-200 hover:border-tan hover:text-cream"
                  >
                    <span className="shrink-0 rounded-full bg-tan px-2 py-1 font-mono text-[9.5px] font-semibold tracking-[0.12em] text-wine">10% OFF</span>
                    Join DZ Circle for 10% off your first order.
                  </Link>
                </>
              ) : (
                <Empty catalog={catalog} />
              )}
            </div>

            <footer className="relative border-t border-cream/12 px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-4 md:px-6 md:pb-6">
              {undo && (
                <div key={undo.id} role="status" className="bag-toast absolute inset-x-5 bottom-full mb-3 overflow-hidden rounded-full bg-cream text-burgundy shadow-[0_14px_40px_-12px_rgb(0_0_0/0.6)] md:inset-x-6">
                  <div className="flex items-center justify-between gap-3 py-2.5 pl-4 pr-2">
                    <span className="truncate text-[12px] font-semibold">
                      Removed {find(undo.item).name} · {undo.item.size}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        useBag.getState().restore(undo.item, undo.at);
                        setUndo(null);
                      }}
                      className="shrink-0 rounded-full bg-burgundy px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-cream"
                    >
                      Undo
                    </button>
                  </div>
                  <span aria-hidden className="bag-toast-timer absolute inset-x-0 bottom-0 h-[2px] origin-left bg-burgundy/50" />
                </div>
              )}
              <div className="flex items-baseline justify-between">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-cream/60">Subtotal</span>
                <PriceTicker value={subtotal} className="font-mono text-[22px]" />
              </div>
              <p className="mt-1 text-[11.5px] text-cream/55">Shipping free. Checkout runs on DUGAZI&apos;s Shopify.</p>
              <button
                type="button"
                disabled={!items.length}
                onClick={() => usePanel.getState().open("checkout")}
                className="group mt-4 flex h-14 w-full items-center justify-between rounded-full bg-cream pl-7 pr-2 text-[13px] font-semibold uppercase tracking-[0.18em] text-burgundy transition-[opacity,scale] active:scale-[0.98] disabled:opacity-35"
              >
                Checkout
                <span className="grid size-10 place-items-center rounded-full bg-burgundy text-cream transition-transform duration-500 group-hover:translate-x-0.5 group-enabled:group-hover:-rotate-45">
                  <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M1 7h12M8 2l5 5-5 5" />
                  </svg>
                </span>
              </button>
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}

function Shipping({ open }: { open: boolean }) {
  return (
    <div className="mx-5 rounded-[14px] border border-cream/14 bg-cream/[0.05] px-4 py-3 md:mx-6">
      <p className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.2em]">
        <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="var(--color-tan)" strokeWidth="1.6">
          <circle cx="7" cy="7" r="6.2" strokeWidth="1" />
          <path d="M4 7.2l2 2 4-4.4" />
        </svg>
        Free shipping unlocked
      </p>
      <div className="mt-2.5 h-[3px] overflow-hidden rounded-full bg-cream/12">
        <div
          className={`h-full origin-left rounded-full bg-[linear-gradient(90deg,var(--color-tan),var(--color-cream))] transition-transform duration-[1100ms] ease-[cubic-bezier(.6,0,.2,1)] motion-reduce:transition-none ${open ? "scale-x-100 delay-300" : "scale-x-0"}`}
        />
      </div>
      <p className="mt-2 text-[11.5px] text-cream/55">DUGAZI ships free on every order.</p>
    </div>
  );
}

function Row({ item, piece, i, open, onRemove }: { item: BagItem; piece: RailItem; i: number; open: boolean; onRemove: () => void }) {
  const { setQty, setSize } = useBag.getState();
  const tick = () => void play("tick");
  return (
    <li
      data-row
      className={`flex gap-3.5 py-4 transition-[opacity,translate] duration-500 ease-out motion-reduce:transition-none md:gap-4 ${open ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"}`}
      style={{ transitionDelay: open ? `${180 + i * 60}ms` : "0ms" }}
    >
      <Link href={`/product/${item.slug}`} aria-label={`${piece.name}, ${item.colour}`} className="self-start">
        <PieceImage item={piece} sizes="88px" className="h-[108px] w-[86px]" />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={`/product/${item.slug}`} className="block truncate text-[13px] font-semibold uppercase tracking-[0.06em]">
              {piece.name}
            </Link>
            <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.14em] text-cream/60">
              {item.colour} · {piece.gsm} GSM
            </p>
          </div>
          <button type="button" onClick={onRemove} aria-label={`Remove ${piece.name}, size ${item.size}`} className="-mr-1.5 -mt-1 grid size-8 shrink-0 place-items-center rounded-full text-cream/55 transition-colors hover:bg-cream/10 hover:text-cream">
            <svg aria-hidden width="10" height="10" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.5">
              <path d="M1 1l10 10M11 1L1 11" />
            </svg>
          </button>
        </div>
        <div role="radiogroup" aria-label={`Size for ${piece.name}`} className="mt-2.5 flex gap-1">
          {SIZES.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={s === item.size}
              onClick={() => (setSize(i, s), tick())}
              className={`h-7 min-w-8 rounded-full px-2 font-mono text-[10.5px] ring-1 transition-colors duration-300 ${s === item.size ? "bg-cream text-burgundy ring-cream" : "text-cream/75 ring-cream/22 hover:text-cream hover:ring-cream/70"}`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center rounded-full ring-1 ring-cream/22">
            <QtyButton label="Decrease quantity" disabled={item.qty <= 1} onClick={() => (setQty(i, item.qty - 1), tick())}>
              <path d="M2 6h8" />
            </QtyButton>
            <span aria-live="polite" aria-label={`Quantity ${item.qty}`} className="w-6 text-center font-mono text-[12px]">
              {item.qty}
            </span>
            <QtyButton label="Increase quantity" disabled={item.qty >= MAX_QTY} onClick={() => (setQty(i, item.qty + 1), tick())}>
              <path d="M2 6h8M6 2v8" />
            </QtyButton>
          </div>
          <p className="text-right font-mono">
            <span className="block text-[14px]">{formatPrice(piece.price * item.qty)}</span>
            {item.qty > 1 && <span className="block text-[9.5px] text-cream/50">{formatPrice(piece.price)} each</span>}
          </p>
        </div>
      </div>
    </li>
  );
}

function QtyButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className="grid size-8 place-items-center rounded-full transition-colors hover:bg-cream/10 disabled:opacity-30">
      <svg aria-hidden width="11" height="11" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.5">
        {children}
      </svg>
    </button>
  );
}

function CompleteLook({ piece, size, look }: { piece: RailItem; size: string; look: number }) {
  return (
    <div className="mt-4 rounded-[16px] border border-cream/14 bg-[rgb(20_3_8/0.22)] p-3.5">
      <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-tan">
        Complete the look <span className="text-cream/45">· Look {pad(look)}</span>
      </p>
      <div className="mt-3 flex items-center gap-3.5">
        <Link href={`/product/${piece.slug}`} aria-label={`${piece.name}, ${piece.colour}`}>
          <PieceImage item={piece} sizes="64px" className="h-[78px] w-[62px]" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-semibold uppercase tracking-[0.06em]">{piece.name}</p>
          <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.14em] text-cream/60">
            {piece.colour} · {formatPrice(piece.price)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            useBag.getState().add({ slug: piece.slug, colour: piece.colour, size });
            void play("bag");
          }}
          className="h-9 shrink-0 rounded-full bg-cream px-4 font-mono text-[10px] uppercase tracking-[0.16em] text-burgundy transition-transform active:scale-95"
        >
          Add · {size}
        </button>
      </div>
    </div>
  );
}

function Empty({ catalog }: { catalog: RailItem[] }) {
  const picks = catalog.filter((c, i) => c.img && c.kind === "top" && catalog.findIndex((x) => x.slug === c.slug && x.img) === i).slice(0, 3);
  return (
    <div className="flex min-h-full flex-col justify-center py-8 text-center">
      <Logo className="mx-auto size-12 opacity-40" />
      <p className="mt-6 font-serif text-[38px] italic leading-[1.05]">Your bag is empty.</p>
      <p className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.22em] text-cream/55">Only cotton allowed.</p>
      <Link
        href="/shop"
        className="mx-auto mt-7 inline-flex h-12 items-center gap-3 rounded-full bg-cream px-7 text-[12px] font-semibold uppercase tracking-[0.18em] text-burgundy transition-transform active:scale-95"
      >
        Shop the rail
        <svg aria-hidden width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M1 7h12M8 2l5 5-5 5" />
        </svg>
      </Link>
      <ul className="mt-9 grid grid-cols-3 gap-2.5 text-left">
        {picks.map((p) => (
          <li key={p.id}>
            <Link href={`/product/${p.slug}`} className="group block">
              <PieceImage item={p} sizes="(max-width: 767px) 30vw, 130px" className="aspect-[4/5] w-full transition-transform duration-500 group-hover:-translate-y-1" />
              <span className="mt-2 block truncate text-[10.5px] font-semibold uppercase tracking-[0.05em]">{p.name}</span>
              <span className="block font-mono text-[10.5px] text-cream/65">{formatPrice(p.price)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
