"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/ui/Logo";
import { formatPrice } from "@/data/products";
import type { RailItem } from "@/lib/rail";
import { layer, useDialog } from "@/lib/useDialog";
import { openSearch, usePanel } from "@/store/bag";
import { PieceImage } from "./PieceImage";

const CHIPS = ["Tees", "Polos", "Joggers", "Oversized", "240 GSM", "Record 03"];

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
/** Everything a colourway can be found by: name, category (+ plural), top/bottom, fit, colour, GSM, drop. */
const haystack = (c: RailItem) =>
  norm(`${c.name} ${c.category} ${c.category}s ${c.category === "tee" ? "t-shirt tshirts" : ""} ${c.kind}s ${c.fit} ${c.colour} ${c.gsm} gsm ${c.gsm}gsm ${c.drop} cotton`);

/** Full-screen burgundy search: huge Anton input, chips, live results from products.ts. "/" opens it on desktop. */
export default function Search({ catalog }: { catalog: RailItem[] }) {
  const open = usePanel((s) => s.panel === "search");
  const close = usePanel((s) => s.close);
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const [mounted, setMounted] = useState(false); // result images load on first open
  if (open && !mounted) setMounted(true);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  useDialog(root, open, close);

  // "/" opens search (desktop keyboards), unless typing somewhere
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey || usePanel.getState().panel) return;
      const t = e.target as HTMLElement;
      if (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      e.preventDefault();
      openSearch();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const { featured, hits } = useMemo(() => {
    const index = catalog.map((c) => ({ c, h: haystack(c) }));
    // one card per product; the colourway that matched, preferring one with a photo; photos first
    const pick = (ok: (h: string) => boolean) => {
      const by = new Map<string, RailItem>();
      for (const { c, h } of index) if (ok(h) && (!by.has(c.slug) || (!by.get(c.slug)!.img && c.img))) by.set(c.slug, c);
      return [...by.values()].sort((a, b) => Number(!a.img) - Number(!b.img));
    };
    const toks = norm(q).split(" ").filter(Boolean);
    return { featured: pick(() => true).filter((c) => c.img), hits: toks.length ? pick((h) => toks.every((t) => h.includes(t))) : null };
  }, [catalog, q]);

  const empty = hits?.length === 0;
  const list = hits ? (empty ? featured.slice(0, 3) : hits) : featured.slice(0, 6);
  const at = Math.min(active, list.length - 1);

  const type = (v: string) => {
    setQ(v);
    setActive(0);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const n = (at + (e.key === "ArrowDown" ? 1 : -1) + list.length) % list.length;
      setActive(n);
      document.getElementById(`dz-opt-${n}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && list[at]) {
      e.preventDefault();
      document.getElementById(`dz-opt-${at}`)?.click(); // a real link click, so the page transition runs
    }
  };

  return (
    <div className="fixed inset-0 z-[58]" style={layer(open, 500)} inert={!open}>
      <div
        ref={root}
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className={`absolute inset-0 flex flex-col bg-[radial-gradient(110%_80%_at_75%_0%,#9a1230_0%,var(--color-burgundy)_42%,var(--color-wine)_100%)] text-cream transition-opacity duration-500 motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`}
      >
        <div
          className={`mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-5 transition-[translate] duration-[700ms] ease-drawer motion-reduce:transition-none md:px-10 ${open ? "translate-y-0" : "-translate-y-6"}`}
          style={{ minHeight: 0 }}
        >
          <div className="flex items-center justify-between pt-4 md:pt-7">
            <span className="flex items-center gap-3">
              <Logo className="size-9" />
              <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-cream/60">Search the rail</span>
            </span>
            <button type="button" onClick={close} aria-label="Close search" className="grid size-11 place-items-center rounded-full ring-1 ring-cream/20 transition-colors hover:bg-cream hover:text-burgundy active:bg-cream/20 md:flex md:w-auto md:gap-3 md:pl-4 md:pr-1.5">
              <kbd className="hidden font-mono text-[10px] uppercase tracking-[0.18em] md:block">Esc</kbd>
              <span className="grid size-8 place-items-center">
                <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.4">
                  <path d="M1 1l10 10M11 1L1 11" />
                </svg>
              </span>
            </button>
          </div>

          <div className="mt-[5vh] flex items-end gap-3 border-b border-tan/45 md:mt-[6vh]">
            <label htmlFor="dz-search" className="sr-only">
              Search products
            </label>
            <input
              ref={input}
              id="dz-search"
              type="text"
              role="combobox"
              aria-expanded={list.length > 0}
              aria-controls="dz-search-results"
              aria-activedescendant={list.length ? `dz-opt-${at}` : undefined}
              aria-autocomplete="list"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
              placeholder="Search"
              value={q}
              onChange={(e) => type(e.target.value)}
              onKeyDown={onKey}
              className="min-w-0 flex-1 bg-transparent pb-1 font-display text-[clamp(56px,10vw,148px)] uppercase leading-[1.08] text-cream caret-tan outline-none placeholder:text-cream/18"
            />
            {q && (
              <button
                type="button"
                onClick={() => (type(""), input.current?.focus())}
                className="tap mb-4 shrink-0 font-mono text-[10px] uppercase tracking-[0.2em] text-cream/60 transition-colors hover:text-cream md:mb-7"
              >
                Clear
              </button>
            )}
          </div>

          <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
            {CHIPS.map((c) => {
              const on = norm(q) === norm(c);
              return (
                <button
                  key={c}
                  type="button"
                  aria-pressed={on}
                  onClick={() => (type(on ? "" : c), input.current?.focus({ preventScroll: true }))}
                  className={`h-11 shrink-0 rounded-full px-4 font-mono text-[11px] uppercase tracking-[0.16em] ring-1 md:h-9 transition-colors duration-300 ${on ? "bg-cream text-burgundy ring-cream" : "ring-cream/30 hover:ring-cream"}`}
                >
                  {c}
                </button>
              );
            })}
          </div>

          <div data-lenis-prevent className="-mx-5 mt-6 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-10 md:-mx-2 md:mt-9 md:px-2">
            {empty ? (
              <div className="mb-6">
                <p className="font-serif text-[clamp(28px,3.4vw,46px)] italic leading-[1.1]">
                  Nothing on the rail for ‘<span className="break-all">{q.trim()}</span>’.
                </p>
                <p className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.22em] text-cream/55">Try a chip above, or one of these</p>
              </div>
            ) : (
              <p className="mb-4 font-mono text-[10.5px] uppercase tracking-[0.22em] text-cream/55" aria-live="polite">
                {hits ? `${hits.length} ${hits.length === 1 ? "piece" : "pieces"}` : "On the rail now"}
              </p>
            )}
            <ul id="dz-search-results" role="listbox" aria-label="Results" className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 md:gap-x-5 lg:grid-cols-6">
              {mounted &&
                list.map((c, i) => (
                  <li key={c.id} role="presentation" className="search-hit" style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
                    <Link
                      id={`dz-opt-${i}`}
                      role="option"
                      aria-selected={i === at}
                      href={`/product/${c.slug}`}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => pathname === `/product/${c.slug}` && close()}
                      className="group block rounded-[14px] outline-none"
                    >
                      <PieceImage
                        item={c}
                        full
                        sizes="(max-width: 639px) 45vw, (max-width: 1023px) 30vw, 210px"
                        className={`aspect-[4/5] w-full ring-offset-4 ring-offset-burgundy transition-[box-shadow,translate] duration-300 ${i === at ? "pointer-fine:-translate-y-1 pointer-fine:ring-1 pointer-fine:ring-cream" : ""}`}
                      />
                      <span className="mt-2.5 block truncate text-[12px] font-semibold uppercase tracking-[0.06em]">{c.name}</span>
                      <span className="mt-0.5 flex items-baseline justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-cream/60">
                        <span className="truncate">{c.colour} · {c.gsm} GSM</span>
                        <span className="shrink-0 text-[12px] text-cream">{formatPrice(c.price)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
