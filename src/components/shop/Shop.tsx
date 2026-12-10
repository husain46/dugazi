"use client";

import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import Grain from "@/components/Grain";
import { lenis } from "@/components/SmoothScroll";
import Piece from "@/components/rail/Piece";
import { useRail } from "@/components/rail/useRail";
import { formatPrice } from "@/data/products";
import type { RailItem } from "@/lib/rail";
import { reducedMotion } from "@/lib/motion";

gsap.registerPlugin(Flip);

const FILTERS = [
  { id: "all", label: "All", test: () => true },
  { id: "tee", label: "Tees", test: (i: RailItem) => i.category === "tee" },
  { id: "oversized", label: "Oversized", test: (i: RailItem) => i.fit === "oversized" },
  { id: "polo", label: "Polos", test: (i: RailItem) => i.category === "polo" },
  { id: "jogger", label: "Joggers", test: (i: RailItem) => i.category === "jogger" },
  { id: "shorts", label: "Shorts", test: () => false }, // none in the range yet
  { id: "drop", label: "Drop", test: (i: RailItem) => i.drop === "RECORD 03" },
] as const;
type FilterId = (typeof FILTERS)[number]["id"];
const SORTS = [
  { id: "featured", label: "Featured" },
  { id: "low", label: "Price: low–high" },
  { id: "high", label: "Price: high–low" },
] as const;
type SortId = (typeof SORTS)[number]["id"];
const GSM = [180, 220, 240, 280];

/**
 * /shop: the same dark gallery as the home rail. Pieces hang from steel hooks on floating rail tubes (2 rails on
 * desktop, rows of 2 on phones). Filters / GSM / sort reflow with GSAP Flip. Products without a real photo hang as
 * a "Coming to the rail" glass card. Every piece → /product/[slug].
 */
export default function Shop({ items }: { items: RailItem[] }) {
  const [filter, setFilter] = useState<FilterId>("all");
  const [gsm, setGsm] = useState<number | null>(null);
  const [sort, setSort] = useState<SortId>("featured");
  const [sheet, setSheet] = useState(false);
  const [per, setPer] = useState(7);
  const root = useRef<HTMLElement>(null);
  const flip = useRef<Flip.FlipState | null>(null);

  const shown = useMemo(() => {
    const f = FILTERS.find((x) => x.id === filter)!;
    const list = items.filter((i) => f.test(i) && (gsm === null || i.gsm === gsm));
    if (sort === "low") list.sort((a, b) => a.price - b.price);
    if (sort === "high") list.sort((a, b) => b.price - a.price);
    return list;
  }, [items, filter, gsm, sort]);
  const key = shown.map((i) => i.id).join("|");
  // a category chip only shows when the range has something in it (Shorts stays hidden until shorts exist)
  const chips = FILTERS.filter((f) => f.id === "all" || items.some(f.test));
  const { onHot } = useRail(root, `${key}/${per}`);

  // rails: as many pieces per rail as fit (2 on phones); at most 2 rails on desktop when the list allows
  const perRail = per <= 2 ? 2 : Math.min(per, Math.max(3, Math.ceil(shown.length / 2)));
  const rails = Array.from({ length: Math.ceil(shown.length / perRail) }, (_, r) => shown.slice(r * perRail, r * perRail + perRail));

  useLayoutEffect(() => {
    const el = root.current!;
    const ro = new ResizeObserver(() => {
      const w = el.querySelector<HTMLElement>("[data-rails]")!.clientWidth;
      setPer(w < 640 ? 2 : Math.max(3, Math.min(8, Math.floor(w / 170))));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Flip: pieces glide to their new rail / slot; newcomers fade up
  useLayoutEffect(() => {
    const st = flip.current;
    flip.current = null;
    if (!st || reducedMotion()) return;
    Flip.from(st, {
      targets: root.current!.querySelectorAll("[data-piece-wrap]"),
      duration: 0.8,
      ease: "expo.out",
      stagger: 0.025,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "expo.out", stagger: 0.04 }),
    });
  }, [key, perRail]);

  const change = (fn: () => void) => {
    const el = root.current!;
    flip.current = Flip.getState(el.querySelectorAll("[data-piece-wrap]"));
    fn();
    const top = el.querySelector<HTMLElement>("[data-rails]")!.getBoundingClientRect().top;
    const bar = el.querySelector<HTMLElement>("[data-bar]")!.getBoundingClientRect().bottom;
    if (top >= bar) return;
    const y = window.scrollY + top - bar - 24;
    if (lenis) lenis.scrollTo(y, { duration: 0.9 });
    else window.scrollTo({ top: y, behavior: reducedMotion() ? "auto" : "smooth" });
  };

  const chip = (on: boolean) =>
    `shrink-0 rounded-full px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-cream/60 ${
      on ? "bg-cream text-burgundy" : "text-cream/75 ring-1 ring-cream/20 hover:text-cream hover:ring-cream/50"
    }`;

  return (
    <main ref={root} className="rail rail-wall relative min-h-svh overflow-x-clip pb-24 text-cream">
      {/* hero strip */}
      <header className="relative px-4 pt-[clamp(110px,14vh,150px)] md:px-[4vw]">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <h1 className="font-display text-[clamp(110px,21vw,330px)] uppercase leading-[0.78] tracking-[-0.01em]">Shop</h1>
          <div className="pb-2 md:pb-5 md:text-right">
            <p className="font-mono text-[12px] uppercase tracking-[0.24em] text-cream/80">RECORD 03 · SS &apos;26</p>
            <p className="mt-2 font-serif text-[clamp(20px,2vw,28px)] italic text-cream/85">Only cotton allowed.</p>
            <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-tan">
              {String(items.length).padStart(2, "0")} pieces · 100% combed cotton
            </p>
          </div>
        </div>
      </header>

      {/* filters */}
      <div data-bar className="sticky top-[76px] z-40 mt-8 md:top-[88px] md:mt-12">
        <div className="mx-3 rounded-[18px] bg-[#170a0c]/90 p-2 ring-1 ring-cream/10 backdrop-blur-[10px] md:mx-[4vw] md:p-2.5">
        <div className="flex items-center gap-3">
          <div role="group" aria-label="Category" className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {chips.map((f) => (
              <button key={f.id} type="button" data-filter={f.id} aria-pressed={filter === f.id} onClick={() => change(() => setFilter(f.id))} className={chip(filter === f.id)}>
                {f.label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Fabric weight" className="hidden items-center gap-1.5 border-l border-cream/10 pl-3 lg:flex">
            {GSM.map((g) => (
              <button key={g} type="button" data-gsm={g} aria-pressed={gsm === g} onClick={() => change(() => setGsm(gsm === g ? null : g))} className={chip(gsm === g)}>
                {g}
              </button>
            ))}
            <span className="pl-1 font-mono text-[10px] uppercase tracking-[0.18em] text-cream/45">GSM</span>
          </div>
          <label className="hidden items-center gap-2 border-l border-cream/10 pl-3 font-mono text-[11px] uppercase tracking-[0.16em] text-cream/60 md:flex">
            Sort
            <select
              value={sort}
              onChange={(e) => change(() => setSort(e.target.value as SortId))}
              className="rounded-full bg-transparent px-2 py-2 text-cream outline-none ring-1 ring-cream/20 focus-visible:ring-cream/60 [&>option]:bg-nero"
            >
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <button type="button" onClick={() => setSheet(true)} className="shrink-0 rounded-full bg-cream/10 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.16em] md:hidden">
            Sort
          </button>
        </div>
        {/* GSM row (below lg) */}
        <div role="group" aria-label="Fabric weight" className="mt-2 flex items-center gap-1.5 overflow-x-auto border-t border-cream/10 px-1 pt-2 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
          <span className="pr-1 font-mono text-[10px] uppercase tracking-[0.18em] text-cream/45">GSM</span>
          {GSM.map((g) => (
            <button key={g} type="button" data-gsm={g} aria-pressed={gsm === g} onClick={() => change(() => setGsm(gsm === g ? null : g))} className={chip(gsm === g)}>
              {g}
            </button>
          ))}
        </div>
        </div>
      </div>

      {/* rails */}
      <div data-rails className="relative mx-4 mt-10 md:mx-[4vw] md:mt-14" aria-live="polite">
        <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.2em] text-cream/50">
          {shown.length ? `${String(shown.length).padStart(2, "0")} on the rail` : ""}
        </p>
        {shown.length === 0 && (
          <div className="grid place-items-center py-24 text-center">
            <p className="font-display text-[clamp(36px,5vw,64px)] uppercase leading-none">Nothing on this rail yet.</p>
            <p className="mt-3 font-serif text-[20px] italic text-cream/70">New cotton is on the way.</p>
            <button type="button" onClick={() => change(() => { setFilter("all"); setGsm(null); })} className={`mt-8 ${chip(false)}`}>
              Show all
            </button>
          </div>
        )}
        {rails.map((rail, r) => (
          <div
            key={r}
            className="relative mb-[clamp(16px,3vw,40px)]"
            style={{ "--S": per <= 2 ? "clamp(300px, 86vw, 380px)" : "clamp(460px, 34vw, 600px)", "--per": per } as CSSProperties}
          >
            {/* floating steel tube on two wires */}
            <div aria-hidden className="absolute inset-x-[2%] top-[calc(var(--hook-y,44px)-3px)] z-10">
              <span className="absolute -top-[38px] left-[3%] h-[38px] w-px bg-gradient-to-b from-transparent to-[#b9bec4]/60" />
              <span className="absolute -top-[38px] right-[3%] h-[38px] w-px bg-gradient-to-b from-transparent to-[#b9bec4]/60" />
              <div className="rail-tube" />
            </div>
            <div
              className="relative flex justify-center [--bottom-h:calc(var(--S)*0.6)] [--floor-y:calc(var(--S)*0.88)] [--hook-y:44px] [--pool-w:1.25] [--top-h:calc(var(--S)*0.43)]"
              style={{ height: "var(--S)" }}
            >
              {rail.map((it) => (
                <div key={it.id} data-flip-id={it.id} data-piece-wrap className="relative w-[calc(100%/var(--per))] min-w-0">
                  <Piece item={it} onHot={onHot} className="[--col:100%]" />
                  <p className="pointer-events-none absolute inset-x-0 top-[calc(var(--floor-y)+4px)] text-center">
                    <span className="block truncate px-1 text-[11px] font-semibold uppercase tracking-[0.1em] md:text-[12px]">{it.name}</span>
                    <span className="mt-0.5 block font-mono text-[10px] text-cream/60 md:text-[11px]">
                      {formatPrice(it.price)} · {it.gsm} GSM
                    </span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* sort sheet (phones) */}
      <div className={`fixed inset-0 z-[70] md:hidden ${sheet ? "" : "pointer-events-none"}`} aria-hidden={!sheet}>
        <button type="button" aria-label="Close" tabIndex={sheet ? 0 : -1} onClick={() => setSheet(false)} className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${sheet ? "opacity-100" : "opacity-0"}`} />
        <div
          role="dialog"
          aria-label="Sort"
          className={`absolute inset-x-0 bottom-0 rounded-t-[24px] bg-[#1d0e10] px-5 pb-[max(24px,env(safe-area-inset-bottom))] pt-3 ring-1 ring-cream/10 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)] ${sheet ? "translate-y-0" : "translate-y-full"}`}
        >
          <span aria-hidden className="mx-auto block h-1 w-10 rounded-full bg-cream/25" />
          <p className="mt-5 font-mono text-[11px] uppercase tracking-[0.22em] text-cream/55">Sort by</p>
          <div className="mt-3 grid gap-1">
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                tabIndex={sheet ? 0 : -1}
                onClick={() => {
                  change(() => setSort(s.id));
                  setSheet(false);
                }}
                className="flex items-center justify-between rounded-[14px] px-4 py-4 text-left text-[15px] font-semibold uppercase tracking-[0.08em] hover:bg-cream/5"
              >
                {s.label}
                {sort === s.id && <span className="size-2.5 rounded-full bg-cream" />}
              </button>
            ))}
          </div>
        </div>
      </div>
      <Grain absolute opacity={0.07} />
    </main>
  );
}
