"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Grain from "@/components/Grain";
import SlashLabel from "@/components/ui/SlashLabel";
import { formatPrice, looks } from "@/data/products";
import { DESK } from "@/lib/motion";
import { AddButton, piecesFor, Thumb, type LookPhotos, type Piece } from "./Lineup";

const pad = (n: number) => String(n).padStart(2, "0");
const LINES = ["Born on the court.", "Only cotton allowed.", "Gets softer every wash.", "Honestly made.", "Made in India."];

/**
 * Where each place in the queue stands: x / y in % of the stage (cqw / cqh, from the centre / the floor line),
 * scale, and how much light he gets. Place 0 is the front; each next one a step behind and to the side.
 */
const PLACES = {
  narrow: { x: [-13, 9, 23, 32, 38], y: [0, -5, -9, -12.5, -15.5], s: [1, 0.8, 0.66, 0.56, 0.49] },
  wide: { x: [-22, -12, -3.5, 3.5, 9.5], y: [0, -4.5, -8.5, -12, -15], s: [1, 0.86, 0.75, 0.66, 0.58] },
};
const DIM = [1, 0.84, 0.74, 0.66, 0.6]; // depth light at rest (desktop, nobody hovered)

type Mode = { tap: boolean; narrow: boolean };

/**
 * The queue: the five RECORD 03 looks standing close in a staggered diagonal on the burgundy studio floor.
 * Touch (phones + tablets): tap a model or swipe → he glides to the front, the light holds on him, the rest step
 * back and to the side; his look card sits under the stage. Desktop: hover → he steps forward into the light,
 * the rest dim; click → his look card. Only transform / opacity / filter change (CSS transitions, no JS per frame).
 */
export default function Queue({ photos }: { photos: LookPhotos }) {
  const pieces = piecesFor(photos);
  const [mode, setMode] = useState<Mode>({ tap: true, narrow: true });
  const [front, setFront] = useState(0); // touch: who is at the front
  const [hover, setHover] = useState(-1); // desktop
  const [open, setOpen] = useState(-1); // desktop: look card
  const swipe = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const fine = window.matchMedia(DESK);
    const narrow = window.matchMedia("(max-width: 767px)");
    const set = () => setMode({ tap: !fine.matches, narrow: narrow.matches });
    set();
    fine.addEventListener("change", set);
    narrow.addEventListener("change", set);
    return () => {
      fine.removeEventListener("change", set);
      narrow.removeEventListener("change", set);
    };
  }, []);

  const go = (i: number) => setFront((i + 5) % 5);
  const lit = mode.tap ? front : hover >= 0 ? hover : open;
  const geo = PLACES[mode.narrow ? "narrow" : "wide"];
  const shift = mode.tap && !mode.narrow ? 8 : 0; // tablet: no side card, centre the queue
  const place = (i: number) => (mode.tap ? (i - front + 5) % 5 : i);
  const spotX = geo.x[mode.tap ? 0 : Math.max(0, lit)] + shift;

  return (
    <section
      id="queue"
      aria-labelledby="queue-title"
      className="relative overflow-hidden bg-nero pb-10 pt-16 text-cream md:pb-16 md:pt-32"
    >
      <div className="relative z-10 mx-auto flex max-w-[1400px] flex-col gap-3 px-5 md:flex-row md:items-end md:justify-between md:px-10">
        <div>
          <SlashLabel parts={["Record 03", "The queue"]} className="text-cream-2" />
          <h2 id="queue-title" className="mt-4 font-display text-[clamp(48px,8vw,128px)] uppercase leading-[0.88]">
            Step up.
          </h2>
        </div>
        <p className="font-serif text-[clamp(20px,2vw,28px)] italic leading-tight text-cream-2 md:pb-3">
          {mode.tap ? "Tap or swipe — he steps to the front." : "Hover a look. Click to shop it."}
        </p>
      </div>

      {/* the studio */}
      <div
        role="group"
        aria-label="Five looks in a queue"
        className="relative mx-auto mt-4 h-[min(64svh,560px)] w-full max-w-[1600px] touch-pan-y overflow-hidden select-none [container-type:size] md:mt-2 md:h-[min(78svh,780px)]"
        onPointerDown={(e) => mode.tap && (swipe.current = { x: e.clientX, y: e.clientY })}
        onPointerUp={(e) => {
          const s = swipe.current;
          swipe.current = null;
          if (!s || !mode.tap) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(front + (dx < 0 ? 1 : -1));
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          const d = e.key === "ArrowRight" ? 1 : -1;
          if (mode.tap) go(front + d);
          else setHover((h) => (Math.max(0, h) + d + 5) % 5);
        }}
      >
        {/* wall + floor */}
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_38%,#800020_0%,#4b0a14_55%,#141211_100%)]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-[34%] bg-[linear-gradient(180deg,rgb(20_18_17/0)_0%,rgb(36_5_11/0.75)_18%,rgb(20_18_17/0.95)_100%)]" />
        <div aria-hidden className="absolute inset-x-0 bottom-[34%] h-px bg-[linear-gradient(90deg,transparent,rgb(255_243_214/0.12),transparent)]" />

        {/* warm spotlight: cone on the wall + pool on the floor, under the lit model */}
        <div
          aria-hidden
          className="pointer-events-none absolute bottom-0 left-1/2 h-full w-[min(70cqw,560px)] transition-[transform,opacity] duration-700 ease-(--ease-out) motion-reduce:transition-none"
          style={{ transform: `translateX(calc(-50% + ${spotX}cqw))`, opacity: lit >= 0 ? 1 : 0.35 }}
        >
          <span className="absolute inset-0 bg-[radial-gradient(42%_78%_at_50%_0%,rgb(255_214_170/0.32),rgb(255_190_150/0.08)_55%,transparent_75%)]" />
          <span className="absolute bottom-[8%] left-1/2 h-[9%] w-[64%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(255_226_190/0.34),transparent)]" />
        </div>

        {looks.map((l, i) => {
          const k = place(i);
          const on = lit === i;
          const step = !mode.tap && on ? 1 : 0; // desktop: steps forward (down the floor, bigger)
          const light = mode.tap ? (k === 0 ? 1.04 : 0.5 - k * 0.04) : lit < 0 ? DIM[k] : on ? 1.06 : 0.42;
          const name = `Look ${pad(i + 1)}: ${pieces[i].map((p) => p.product.name).join(" + ")}`;
          const style: CSSProperties = {
            transform: `translate3d(calc(-50% + ${geo.x[k] + shift}cqw), ${geo.y[k] + step * 4}cqh, 0) scale(${geo.s[k] * (1 + step * 0.12)})`,
            filter: `brightness(${light})`,
            zIndex: on ? 20 : 10 - k,
          };
          return (
            <button
              key={l.model}
              type="button"
              aria-label={name}
              aria-pressed={mode.tap ? front === i : open === i}
              data-cursor={mode.tap ? undefined : "Shop"}
              className="group pointer-events-none absolute bottom-[12%] left-1/2 aspect-[0.36] h-[84%] origin-bottom outline-none transition-[transform,filter] duration-700 ease-(--ease-out) will-change-transform focus-visible:[&>span:first-child]:ring-1 focus-visible:[&>span:first-child]:ring-cream/60 motion-reduce:transition-none"
              style={style}
              onClick={() => (mode.tap ? go(i) : setOpen(i))}
              onPointerEnter={(e) => e.pointerType === "mouse" && setHover(i)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setHover(-1)}
              onFocus={() => !mode.tap && setHover(i)}
              onBlur={() => !mode.tap && setHover(-1)}
            >
              {/* hit area: his body only, so the ones behind stay tappable where they show */}
              <span aria-hidden className="pointer-events-auto absolute inset-x-[20%] bottom-0 top-[2%] rounded-[30px]" />
              <span className="absolute inset-0 rounded-[30px]">
                <Image
                  src={`/assets/outfit/look-${l.model}.webp`}
                  alt=""
                  fill
                  quality={90}
                  sizes="(max-width: 767px) 200px, 280px"
                  className="object-contain object-bottom"
                />
              </span>
              {/* floor reflection + contact shadow */}
              <span aria-hidden className="absolute inset-x-0 top-full h-[34%] overflow-hidden opacity-25">
                <span className="absolute inset-x-0 top-0 h-[294%] -scale-y-100 [mask-image:linear-gradient(to_bottom,transparent_82%,#000)]">
                  <Image src={`/assets/outfit/look-${l.model}.webp`} alt="" fill quality={60} sizes="(max-width: 767px) 120px, 160px" className="object-contain object-bottom" />
                </span>
              </span>
              <span aria-hidden className="absolute left-1/2 top-[99%] h-[3%] w-[90%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(0_0_0/0.6),transparent)]" />
              {/* desktop: tag over his head */}
              {!mode.tap && (
                <span
                  aria-hidden
                  className="absolute bottom-full left-1/2 mb-3 -translate-x-1/2 whitespace-nowrap rounded-full bg-cream px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-burgundy shadow-[0_10px_30px_-10px_rgb(0_0_0/0.7)] transition-[opacity,translate] duration-300"
                  style={{ opacity: on ? 1 : 0, translate: on ? "0 0" : "0 6px" }}
                >
                  Look {pad(i + 1)} · {formatPrice(pieces[i].reduce((s, p) => s + p.product.price, 0))}
                </span>
              )}
            </button>
          );
        })}

        {/* desktop: the clicked look */}
        {!mode.tap && (
          <div
            className="absolute right-6 top-1/2 z-30 w-[340px] -translate-y-1/2 transition-[opacity,translate] duration-500 ease-(--ease-out) xl:right-10"
            style={{ opacity: open >= 0 ? 1 : 0, translate: open >= 0 ? "0 -50%" : "24px -50%", pointerEvents: open >= 0 ? "auto" : "none" }}
            inert={open < 0}
          >
            <LookCard n={Math.max(0, open)} pieces={pieces[Math.max(0, open)]} onClose={() => setOpen(-1)} />
          </div>
        )}
        <Grain absolute opacity={0.06} />
      </div>

      {/* touch: dots + the front look's card, under the stage (never over his body) */}
      {mode.tap && (
        <div className="relative z-10 mx-auto mt-5 max-w-[560px] px-3">
          <div className="mb-4 flex items-center justify-center gap-1">
            <Arrow dir={-1} onClick={() => go(front - 1)} />
            {looks.map((l, i) => (
              <button
                key={l.model}
                type="button"
                aria-label={`Look ${pad(i + 1)}`}
                aria-current={front === i}
                onClick={() => go(i)}
                className="grid size-11 place-items-center"
              >
                <span className={`block h-1.5 rounded-full transition-[width,background-color] duration-300 ${front === i ? "w-6 bg-cream" : "w-1.5 bg-cream/35"}`} />
              </button>
            ))}
            <Arrow dir={1} onClick={() => go(front + 1)} />
          </div>
          <p className="sr-only" aria-live="polite">
            Look {front + 1} of 5
          </p>
          <LookCard n={front} pieces={pieces[front]} />
        </div>
      )}
    </section>
  );
}

function Arrow({ dir, onClick }: { dir: 1 | -1; onClick: () => void }) {
  return (
    <button type="button" aria-label={dir > 0 ? "Next look" : "Previous look"} onClick={onClick} className="grid size-11 place-items-center rounded-full text-cream/80 active:bg-cream/10">
      <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" style={{ scale: `${dir} 1` }}>
        <path d="M6 3l5 5-5 5" />
      </svg>
    </button>
  );
}

function LookCard({ n, pieces, onClose }: { n: number; pieces: Piece[]; onClose?: () => void }) {
  const total = pieces.reduce((s, p) => s + p.product.price, 0);
  return (
    <div data-card className="rounded-[20px] border border-cream/15 bg-[rgb(34_5_11/0.92)] p-4 text-cream shadow-[0_30px_70px_-30px_rgb(0_0_0/0.9)]">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-cream-2/80">
            Look {pad(n + 1)} <span className="text-tan">/ 05 · Record 03</span>
          </p>
          <p className="mt-1 font-serif text-[22px] italic leading-tight text-cream-2">{LINES[n]}</p>
        </div>
        {onClose && (
          <button type="button" onClick={onClose} aria-label="Close" className="-m-2 grid size-11 shrink-0 place-items-center rounded-full text-cream/80 hover:bg-cream/10 active:bg-cream/15">
            <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.4">
              <path d="M1 1l10 10M11 1L1 11" />
            </svg>
          </button>
        )}
      </div>
      <ul className="space-y-2.5">
        {pieces.map((p) => (
          <li key={p.slug} className="flex items-center gap-3">
            <Link href={`/product/${p.slug}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-3">
              <Thumb piece={p} className="h-[62px] w-[50px]" sizes="100px" />
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-semibold uppercase tracking-[0.08em]">{p.product.name}</span>
                <span className="mt-0.5 block truncate font-mono text-[9.5px] uppercase tracking-[0.14em] text-cream-2/70">
                  {p.colour} · {p.product.gsm} GSM
                </span>
                <span className="mt-1 block font-mono text-[13px]">{formatPrice(p.product.price)}</span>
              </span>
            </Link>
            <AddButton pieces={[p]} className="h-11 px-4" />
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-cream/15 pt-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-cream-2">
          Full look <span className="ml-1 text-[13px] text-cream">{formatPrice(total)}</span>
        </p>
        <AddButton pieces={pieces} label="Add look" className="h-11 bg-burgundy px-4 ring-burgundy" />
      </div>
    </div>
  );
}
