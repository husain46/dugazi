"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { formatPrice, getProduct, looks, type Product } from "@/data/products";
import { addToBag } from "@/lib/flyToBag";
import { FIGS } from "./figure";
import { LINEUP, type Rect } from "./scene";

export type Piece = { slug: string; colour: string; product: Product; swatch: string; photo: string | null };
export type LookPhotos = { top: string | null; bottom: string | null }[];

/** Each look's [top, bottom] with its product, photo (or swatch colour when there's no photo yet). */
export const piecesFor = (photos: LookPhotos): Piece[][] =>
  looks.map((l, i) =>
    [l.top, l.bottom].map((item, j) => ({
      ...item,
      product: getProduct(item.slug)!,
      swatch: j ? FIGS[i].bottom.colour : FIGS[i].top.colour,
      photo: j ? photos[i].bottom : photos[i].top,
    })),
  );

const pad = (n: number) => String(n).padStart(2, "0");
const EDGES = [0, ...LINEUP.gaps, 1];
const RISE = 26;
const hit = "pointer-events-auto absolute rounded-[40px] outline-none focus-visible:ring-1 focus-visible:ring-cream/60";

/** Product photo, or a grained colour swatch when the photo doesn't exist yet. */
export function Thumb({ piece, className, sizes = "80px" }: { piece: Piece; className: string; sizes?: string }) {
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-[10px] ${className}`} style={{ background: piece.swatch }}>
      {piece.photo ? (
        <Image src={piece.photo} alt={`${piece.product.name}, ${piece.colour}`} fill sizes={sizes} className="object-cover" />
      ) : (
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(90%_70%_at_30%_20%,rgb(255_243_214/0.22),transparent_60%)]" />
      )}
      <span aria-hidden className="absolute inset-0 rounded-[10px] ring-1 ring-inset ring-cream/15" />
    </span>
  );
}

/** "Add" → flies to the bag in size M (changeable in the bag). Shows "Added" for a moment. */
export function AddButton({ pieces, label = "Add", className = "" }: { pieces: Piece[]; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const id = setTimeout(() => setDone(false), 1400);
    return () => clearTimeout(id);
  }, [done]);
  return (
    <button
      type="button"
      onClick={(e) => {
        const card = e.currentTarget.closest("li, [data-card]") ?? e.currentTarget;
        void addToBag(pieces.map((p) => ({ slug: p.slug, colour: p.colour, size: "M", img: p.photo })), card);
        setDone(true);
      }}
      className={`relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 font-mono text-[10px] uppercase tracking-[0.18em] ring-1 transition-colors duration-300 ${
        done ? "bg-cream text-burgundy ring-cream" : "text-cream ring-cream/50 hover:bg-cream hover:text-burgundy"
      } ${className}`}
    >
      {done ? "Added ✓" : `${label} +`}
    </button>
  );
}

/** Dot on the model → elbow line → burgundy card (photo, name, price, Add). Click the card → product page. */
function PieceCard({ piece, x, y, run, side, shown, delay }: { piece: Piece; x: number; y: number; run: number; side: 1 | -1; shown: boolean; delay: number }) {
  const w = RISE + run;
  return (
    <div className="absolute" style={{ left: x, top: y }}>
      <svg aria-hidden width={w} height={RISE + 2} className="pointer-events-none absolute bottom-0 overflow-visible" style={side > 0 ? { left: 0 } : { right: 0 }}>
        <path
          d={side > 0 ? `M0 ${RISE + 1}L${RISE} 1H${w}` : `M${w} ${RISE + 1}L${run} 1H0`}
          fill="none"
          stroke="var(--color-cream)"
          strokeWidth="1.25"
          pathLength={1}
          strokeDasharray="1"
          className="transition-[stroke-dashoffset] duration-500 ease-out"
          style={{ strokeDashoffset: shown ? 0 : 1, transitionDelay: `${shown ? delay : 0}ms` }}
        />
      </svg>
      <div
        data-card
        className="absolute flex w-[290px] items-center gap-3 rounded-xl bg-burgundy p-2.5 pr-3 text-cream shadow-[0_22px_50px_-14px_rgb(0_0_0/0.75)] ring-1 ring-cream/15 transition-[opacity,translate] duration-500 ease-out"
        style={{
          top: -RISE,
          [side > 0 ? "left" : "right"]: w + 6,
          translate: `${shown ? 0 : -14 * side}px -50%`,
          opacity: shown ? 1 : 0,
          pointerEvents: shown ? "auto" : "none",
          transitionDelay: `${shown ? delay + 280 : 0}ms`,
        }}
      >
        <Link href={`/product/${piece.slug}`} data-cursor="View" className="shrink-0">
          <Thumb piece={piece} className="h-[66px] w-[52px]" />
        </Link>
        <span className="min-w-0 flex-1">
          <Link href={`/product/${piece.slug}`} data-cursor="View" className="-my-[13px] block truncate py-[13px] text-[12px] font-semibold uppercase tracking-[0.06em]">
            {piece.product.name}
          </Link>
          <span className="mt-0.5 block truncate font-mono text-[9.5px] uppercase tracking-[0.14em] text-cream/65">
            {piece.colour} · {piece.product.gsm} GSM
          </span>
          <span className="mt-1.5 flex items-center justify-between gap-2">
            <span className="font-mono text-[13px]">{formatPrice(piece.product.price)}</span>
            <AddButton pieces={[piece]} className="h-7" />
          </span>
        </span>
      </div>
    </div>
  );
}

/** Mobile: the tapped look's pieces in a bottom sheet. */
function Sheet({ look, pieces, onClose }: { look: number; pieces: Piece[] | null; onClose: () => void }) {
  const open = look >= 0 && !!pieces;
  const [last, setLast] = useState({ look: 0, pieces: pieces ?? [] });
  if (open && last.look !== look) setLast({ look, pieces });
  const shown = open ? pieces : last.pieces;
  const n = open ? look : last.look;
  return (
    <div
      role="dialog"
      aria-label={`Look ${pad(n + 1)}`}
      aria-hidden={!open}
      inert={!open}
      className="absolute inset-x-2 bottom-2 z-30 rounded-[20px] md:inset-x-auto md:bottom-6 md:right-6 md:w-[400px] border border-cream/15 bg-[rgb(20_6_9/0.82)] p-3.5 text-cream shadow-[0_-20px_60px_-20px_rgb(0_0_0/0.8)] backdrop-blur-[8px] transition-[translate,opacity] duration-500 ease-out"
      style={{ translate: open ? "0 0" : "0 110%", opacity: open ? 1 : 0 }}
    >
      <div className="mb-3 flex items-center justify-between">
        <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-cream-2/80">
          Look {pad(n + 1)} <span className="text-tan">/ Record 03</span>
        </p>
        <button type="button" onClick={onClose} aria-label="Close" className="-m-2.5 grid size-11 place-items-center rounded-full text-cream/80">
          <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.4">
            <path d="M1 1l10 10M11 1L1 11" />
          </svg>
        </button>
      </div>
      <ul className="space-y-2.5">
        {shown.map((p) => (
          <li key={p.slug} className="flex items-center gap-3">
            <Link href={`/product/${p.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Thumb piece={p} className="h-[62px] w-[50px]" />
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-semibold uppercase tracking-[0.08em]">{p.product.name}</span>
                <span className="mt-0.5 block truncate font-mono text-[9.5px] uppercase tracking-[0.14em] text-cream-2/70">
                  {p.colour} · {p.product.gsm} GSM
                </span>
                <span className="mt-1 block font-mono text-[13px]">{formatPrice(p.product.price)}</span>
              </span>
            </Link>
            <AddButton pieces={[p]} />
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-cream/15 pt-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-cream-2">
          Full look <span className="ml-1 text-[13px] text-cream">{formatPrice(shown.reduce((s, p) => s + p.product.price, 0))}</span>
        </p>
        <AddButton pieces={shown} label="Add look" className="h-9 bg-burgundy ring-burgundy" />
      </div>
    </div>
  );
}

/**
 * The interactive lineup (over the canvas). Desktop: hover a model → he keeps his spotlight, the rest dim to 30%,
 * dots on his top and bottom, cards slide out on lines. Click → product page. Touch: tap → bottom sheet.
 */
export default function Lineup({ rect, touch, pieces, onFocus }: { rect: Rect | null; touch: boolean; pieces: Piece[][]; onFocus: (i: number) => void }) {
  const [active, setActive] = useState(-1);
  const [sheet, setSheet] = useState(-1);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const focus = (i: number) => {
    clearTimeout(timer.current);
    setActive(i);
    onFocus(i);
  };
  const leave = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => focus(-1), 160);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  if (!rect) return null;

  const r = rect;
  return (
    <>
      {looks.map((l, i) => {
        const left = r.x + EDGES[i] * r.w;
        const width = (EDGES[i + 1] - EDGES[i]) * r.w;
        const cx = r.x + LINEUP.centres[i] * r.w;
        const side: 1 | -1 = i < 3 ? 1 : -1;
        const edge = side > 0 ? left + width : left;
        const on = active === i;
        const label = `Look ${pad(i + 1)}: ${pieces[i].map((p) => p.product.name).join(" + ")}`;
        const box = { left, width, top: r.y + LINEUP.head * r.h, height: (LINEUP.feet - LINEUP.head) * r.h };
        const spots = [
          { x: cx + 0.012 * r.w * side, y: r.y + LINEUP.top * r.h },
          { x: cx - 0.022 * r.w * side, y: r.y + LINEUP.bottom * r.h },
        ];
        return (
          <div
            key={l.model}
            className={`pointer-events-none absolute inset-0 ${on ? "z-20" : "z-10"}`}
            onPointerEnter={(e) => e.pointerType === "mouse" && focus(i)}
            onPointerLeave={(e) => e.pointerType === "mouse" && leave()}
          >
            {touch ? (
              <button
                type="button"
                aria-label={label}
                aria-expanded={sheet === i}
                className={hit}
                style={box}
                onClick={() => {
                  const next = sheet === i ? -1 : i;
                  setSheet(next);
                  focus(next);
                }}
              />
            ) : (
              <Link href={`/product/${l.top.slug}`} aria-label={label} data-cursor="View" className={hit} style={box} onFocus={() => focus(i)} onBlur={leave} />
            )}
            {/* dots on his top + bottom */}
            {spots.map((s, j) => (
              <div
                key={j}
                aria-hidden
                className="absolute -translate-x-1/2 -translate-y-1/2 transition-[opacity,scale] duration-400"
                style={{ left: s.x, top: s.y, opacity: on ? 1 : 0, scale: on ? 1 : 0.4, transitionDelay: on ? `${j * 70}ms` : "0ms" }}
              >
                <span className="relative grid size-9 place-items-center">
                  <span className="hotspot-pulse absolute inset-1.5 rounded-full border border-cream" />
                  <span className="relative size-3 rounded-full bg-burgundy shadow-[0_0_0_4px_rgb(255_243_214/0.18)] ring-2 ring-cream" />
                </span>
              </div>
            ))}
            {/* cards on lines (desktop) */}
            {!touch &&
              pieces[i].map((p, j) => (
                <PieceCard
                  key={p.slug}
                  piece={p}
                  x={spots[j].x}
                  y={spots[j].y}
                  run={Math.max(30, (edge - spots[j].x) * side + 18)}
                  side={side}
                  shown={on}
                  delay={j * 90}
                />
              ))}
          </div>
        );
      })}
      {touch && (
        <Sheet
          look={sheet}
          pieces={sheet >= 0 ? pieces[sheet] : null}
          onClose={() => {
            setSheet(-1);
            focus(-1);
          }}
        />
      )}
    </>
  );
}
