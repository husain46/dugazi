"use client";

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import Grain from "@/components/Grain";
import LineCard from "@/components/ui/LineCard";
import Logo from "@/components/ui/Logo";
import { cutoutPath, formatPrice, getProduct, looks, pieceKey as keyOf, type Piece, type Shot } from "@/data/products";
import { flyToBag } from "@/lib/flyToBag";
import { reducedMotion } from "@/lib/motion";
import { useBag } from "@/store/bag";
import Dice from "./Dice";

gsap.registerPlugin(Flip);

const productOf = (p: Piece) => getProduct(p.slug)!;
type Cat = "all" | "top" | "bottom";
const CATS: { id: Cat; label: string }[] = [
  { id: "all", label: "All" },
  { id: "top", label: "Tops" },
  { id: "bottom", label: "Bottoms" },
];

type Mode = "model" | "flat" | "empty";

/**
 * Make your outfit (Puma-style): pick a top + bottom (tap again to take it off). If the pair was shot on a model (the
 * 5 looks + composites from scripts/outfits.py, see `shots`), that model stands on the stage; any other pair, or a
 * single piece, is shown honestly as a flat-lay of the product cut-outs. Nothing picked → an empty stage.
 */
export default function MakeOutfit({ pieces, shots }: { pieces: Piece[]; shots: Shot[] }) {
  const tops = pieces.filter((p) => p.kind === "top");
  const bottoms = pieces.filter((p) => p.kind === "bottom");
  const models = [...new Set(shots.map((s) => s.model))].sort((a, b) => a - b);
  const first = shots.find((s) => s.look) ?? shots[0];

  const [top, setTop] = useState<string | null>(first?.top ?? (tops[0] ? keyOf(tops[0]) : null));
  const [bottom, setBottom] = useState<string | null>(first?.bottom ?? (bottoms[0] ? keyOf(bottoms[0]) : null));
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<Cat>("all");
  const [added, setAdded] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const [warm, setWarm] = useState(false); // mount every shot once the section is near (they're ~30 KB each)

  const shot = top && bottom ? shots.find((s) => s.top === top && s.bottom === bottom) : undefined;
  const shotId = shot?.id ?? "";
  const mode: Mode = shot ? "model" : top || bottom ? "flat" : "empty";
  const topPiece = tops.find((p) => keyOf(p) === top);
  const bottomPiece = bottoms.find((p) => keyOf(p) === bottom);
  const total = (topPiece ? productOf(topPiece).price : 0) + (bottomPiece ? productOf(bottomPiece).price : 0);

  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLDivElement>(null);
  const empty = useRef<HTMLDivElement>(null);
  const totalEl = useRef<HTMLSpanElement>(null);
  const flip = useRef<{ key: string; state: Flip.FlipState } | null>(null);
  const dir = useRef(1);
  const prev = useRef<{ top: string | null; bottom: string | null; shot: string; mode: Mode } | null>(null);
  const addTimer = useRef(0);

  /* ---------- stage transitions (transform/opacity only) ---------- */
  useLayoutEffect(() => {
    const s = stage.current!;
    const shotEl = (id: string) => (id ? s.querySelector<HTMLElement>(`[data-shot="${id}"]`) : null);
    const pieceEl = (k: string | null) => (k ? s.querySelector<HTMLElement>(`[data-piece="${k}"]`) : null);
    const p = prev.current;
    prev.current = { top, bottom, shot: shotId, mode };
    const allShots = s.querySelectorAll<HTMLElement>("[data-shot]");
    const allPieces = s.querySelectorAll<HTMLElement>("[data-piece]");
    const rest = { x: 0, y: 0, rotation: 0, scale: 1 };
    const on = <T,>(a: (T | null)[]) => a.filter((x): x is T => !!x);

    if (!p || reducedMotion()) {
      gsap.killTweensOf([...allShots, ...allPieces, flat.current, empty.current]);
      gsap.set([...allShots, ...allPieces], { autoAlpha: 0 });
      gsap.set(on([shotEl(shotId)]), { autoAlpha: 1, ...rest });
      gsap.set(flat.current, { autoAlpha: mode === "flat" ? 1 : 0, scale: 1 });
      gsap.set(empty.current, { autoAlpha: mode === "empty" ? 1 : 0, y: 0 });
      gsap.set(on([pieceEl(top), pieceEl(bottom)]), { autoAlpha: 1, ...rest });
      flip.current = null;
      return;
    }

    // anything not leaving or arriving is hidden at once (keeps fast clicking clean)
    const live = new Set(on([shotEl(p.shot), shotEl(shotId), pieceEl(p.top), pieceEl(top), pieceEl(p.bottom), pieceEl(bottom)]));
    [...allShots, ...allPieces].forEach((el) => {
      if (!live.has(el)) {
        gsap.killTweensOf(el);
        gsap.set(el, { autoAlpha: 0 });
      }
    });

    const d = dir.current;
    dir.current = 1;
    if (p.shot !== shotId) {
      const was = shotEl(p.shot);
      const now = shotEl(shotId);
      if (was) gsap.to(was, { autoAlpha: 0, scale: 1.03, x: -d * 36, duration: 0.5, ease: "power2.in", overwrite: true });
      if (now)
        gsap.fromTo(now, { autoAlpha: 0, scale: 0.95, x: d * 36 }, { autoAlpha: 1, ...rest, duration: 0.9, delay: was ? 0.22 : 0.12, ease: "expo.out", overwrite: true });
    }

    const flatWas = p.mode === "flat";
    const flatNow = mode === "flat";
    if (flatWas !== flatNow)
      gsap.to(flat.current, flatNow
        ? { autoAlpha: 1, scale: 1, startAt: { scale: 0.96 }, duration: 0.7, delay: 0.15, ease: "expo.out", overwrite: true }
        : { autoAlpha: 0, scale: 1.02, duration: 0.4, delay: mode === "empty" ? 0.25 : 0, ease: "power2.in", overwrite: true });
    if ((p.mode === "empty") !== (mode === "empty"))
      gsap.to(empty.current, mode === "empty"
        ? { autoAlpha: 1, y: 0, startAt: { y: 14 }, duration: 0.8, delay: 0.35, ease: "expo.out", overwrite: true }
        : { autoAlpha: 0, y: -10, duration: 0.3, ease: "power2.in", overwrite: true });

    const f = flip.current;
    flip.current = null;
    for (const [old, now] of [[p.top, top], [p.bottom, bottom]]) {
      if (old === now) continue;
      const out = pieceEl(old);
      const into = pieceEl(now);
      if (out) {
        if (flatWas) gsap.to(out, { x: now ? -80 : 0, y: now ? 0 : 40, rotation: now ? -7 : 0, autoAlpha: 0, duration: 0.45, ease: "power2.in", overwrite: true });
        else {
          gsap.killTweensOf(out);
          gsap.set(out, { autoAlpha: 0 });
        }
      }
      if (!into) continue;
      if (f?.key === now && flatNow) {
        // the picked tile's photo flies onto the stage
        gsap.killTweensOf(into);
        gsap.set(into, { autoAlpha: 1, ...rest });
        Flip.from(f.state, { targets: into.querySelector("img"), duration: 0.8, ease: "expo.out", scale: true, zIndex: 40 });
      } else if (flatWas && flatNow) {
        gsap.fromTo(into, { x: 80, rotation: 6, autoAlpha: 0 }, { ...rest, autoAlpha: 1, duration: 0.75, delay: 0.18, ease: "expo.out", overwrite: true });
      } else {
        gsap.killTweensOf(into);
        gsap.set(into, { autoAlpha: 1, ...rest });
      }
    }
  }, [top, bottom, shotId, mode]);

  /* ---------- total ticker ---------- */
  const shownTotal = useRef(total);
  useEffect(() => {
    const el = totalEl.current!;
    const o = { v: shownTotal.current };
    shownTotal.current = total;
    if (reducedMotion()) {
      el.textContent = formatPrice(total);
      return;
    }
    const t = gsap.to(o, { v: total, duration: 0.7, ease: "power3.out", onUpdate: () => void (el.textContent = formatPrice(Math.round(o.v))) });
    return () => void t.kill();
  }, [total]);

  /* ---------- pause loops (hotspot pulse) off screen; narrow layout ---------- */
  useEffect(() => {
    const el = root.current!;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-off", !e.isIntersecting), { rootMargin: "100px" });
    io.observe(el);
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      setWarm(true);
      near.disconnect();
    }, { rootMargin: "600px" });
    near.observe(el);
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => {
      io.disconnect();
      near.disconnect();
      mq.removeEventListener("change", sync);
      clearTimeout(addTimer.current);
    };
  }, []);

  const pick = (p: Piece, e?: MouseEvent<HTMLButtonElement>) => {
    const k = keyOf(p);
    const set = p.kind === "top" ? setTop : setBottom;
    flip.current = null;
    if (k === (p.kind === "top" ? top : bottom)) return set(null); // tap again = take it off
    const img = e?.currentTarget.querySelector("img");
    if (img && !reducedMotion()) flip.current = { key: k, state: Flip.getState(img) };
    set(k);
  };

  const wear = (t: string, b: string) => {
    flip.current = null;
    setTop(t);
    setBottom(b);
  };

  // rotate arrows: next model in his own top; keep the chosen bottom when he's been shot in it
  const current = shot?.model ?? looks.find((l) => keyOf(l.top) === top)?.model ?? 0;
  const step = (d: 1 | -1) => {
    const i = models.indexOf(current);
    const m = models[i === -1 ? (d > 0 ? 0 : models.length - 1) : (i + d + models.length) % models.length];
    const l = looks.find((x) => x.model === m)!;
    const t = keyOf(l.top);
    dir.current = d;
    wear(t, bottom && shots.some((s) => s.top === t && s.bottom === bottom) ? bottom : keyOf(l.bottom));
  };

  const shuffle = () => {
    const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
    let t: Piece, b: Piece;
    do {
      t = any(tops);
      b = any(bottoms);
    } while (keyOf(t) === top && keyOf(b) === bottom && tops.length * bottoms.length > 1);
    wear(keyOf(t), keyOf(b));
  };

  const addLook = () => {
    if (!topPiece || !bottomPiece) return;
    const add = useBag.getState().add;
    const s = stage.current!;
    const fig = s.querySelector<HTMLElement>(`[data-shot="${shotId}"] [data-figure]`);
    [topPiece, bottomPiece].forEach((p, i) => {
      let r: DOMRect;
      if (fig) {
        const f = fig.getBoundingClientRect();
        r = new DOMRect(f.left, f.top + f.height * (i ? 0.5 : 0.12), f.width, f.height * 0.38);
      } else r = s.querySelector(`[data-piece="${keyOf(p)}"] img`)!.getBoundingClientRect();
      void flyToBag(cutoutPath(p), r, i * 0.14).then(() => add({ slug: p.slug, colour: p.colour, size: "M" }));
    });
    setAdded((n) => n + 1);
    clearTimeout(addTimer.current);
    addTimer.current = window.setTimeout(() => setAdded(0), 2800);
  };

  const q = query.trim().toLowerCase();
  const listed = pieces.filter((p) => {
    if (cat !== "all" && p.kind !== cat) return false;
    if (!q) return true;
    const pr = productOf(p);
    return `${pr.name} ${p.colour} ${pr.category} ${p.kind}s ${pr.gsm}`.toLowerCase().includes(q);
  });

  const tile = (p: Piece, size: "grid" | "row") => {
    const pr = productOf(p);
    const k = keyOf(p);
    const on = k === top || k === bottom;
    return (
      <button
        key={k}
        type="button"
        aria-pressed={on}
        aria-label={`${pr.name}, ${p.colour}, ${formatPrice(pr.price)}`}
        onClick={(e) => pick(p, e)}
        className={`group block text-left outline-none ${size === "row" ? "w-[42vw] max-w-[168px] shrink-0 snap-start" : "w-full"}`}
      >
        <span
          className={`relative grid aspect-square place-items-center overflow-hidden rounded-[12px] bg-[#5f0019] ring-inset transition-[box-shadow] duration-300 group-focus-visible:ring-2 group-focus-visible:ring-cream/70 ${
            on ? "ring-2 ring-cream" : "ring-1 ring-cream/10 group-hover:ring-cream/35"
          }`}
        >
          <span aria-hidden className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_40%,rgb(255_243_214/0.09),transparent)]" />
          <Image
            src={cutoutPath(p)}
            alt=""
            data-flip-id={k}
            width={240}
            height={240}
            sizes="(min-width: 768px) 150px, 32vw"
            className="absolute inset-[11%] h-[78%] w-[78%] object-contain drop-shadow-[0_10px_14px_rgb(20_0_6/0.45)] transition-transform duration-500 ease-out group-hover:scale-[1.05]"
          />
          {on && (
            <span aria-hidden className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-cream text-burgundy">
              <svg viewBox="0 0 12 12" className="size-3 fill-none stroke-current stroke-2">
                <path d="M2.5 6.2 5 8.5l4.5-5" />
              </svg>
            </span>
          )}
        </span>
        <span className="mt-2.5 block truncate text-[12px] font-semibold uppercase tracking-[0.1em]">{pr.name}</span>
        <span className="mt-0.5 flex items-baseline justify-between gap-2 font-mono text-[11px]">
          <span className="truncate text-cream/55">{p.colour}</span>
          <span>{formatPrice(pr.price)}</span>
        </span>
      </button>
    );
  };

  const card = (p: Piece, x: number, y: number, side: "left" | "right") => {
    const pr = productOf(p);
    return <LineCard key={keyOf(p)} x={x} y={y} name={pr.name} price={pr.price} meta={p.colour} side={side} run={narrow ? 12 : 44} />;
  };

  const no = shot ? String(shot.model).padStart(2, "0") : null;
  const label = shot ? `${shot.look ? "Look" : "Model"} ${no}` : mode === "flat" ? "Flat-lay" : "Your look";
  const sub = shot ? "Shot on model." : mode === "flat" ? (top && bottom ? "Your pairing. Not shot yet." : "Add the other half.") : "";
  const only = mode === "flat" && !(top && bottom); // a single piece on the stage: centre it

  return (
    <section
      ref={root}
      id="make-your-outfit"
      aria-labelledby="outfit-title"
      className="outfit relative z-[1] -mt-8 overflow-x-clip rounded-t-[32px] bg-burgundy pb-11 pt-[clamp(88px,8vw,112px)] text-cream md:pb-28"
    >
      <Grain absolute opacity={0.06} />
      <div className="mx-auto max-w-[1400px] px-4 md:px-10">
        {/* title */}
        <div className="flex items-end justify-between gap-6">
          <div>
            <p className="mb-3 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.24em] text-cream/70">
              <Logo className="size-7" /> Outfit builder · RECORD 03
            </p>
            <h2 id="outfit-title" className="font-display text-[clamp(48px,7.4vw,112px)] uppercase leading-[0.88]">
              Make your outfit
            </h2>
          </div>
          <p className="hidden max-w-[30ch] pb-2 font-serif text-[clamp(18px,1.7vw,24px)] italic leading-snug text-cream/85 md:block">
            Pick a top. Pick a bottom. Only cotton allowed.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:mt-10 md:h-[clamp(470px,calc(100svh-400px),720px)] md:grid-cols-[minmax(320px,400px)_1fr] lg:gap-8">
          {/* ---------- picker (desktop) ---------- */}
          <div className="glass hidden min-h-0 flex-col p-4 md:flex lg:p-5">
            <div className="flex items-center gap-2">
              <label className="flex h-11 flex-1 items-center gap-2.5 rounded-full bg-wine/50 px-4 ring-1 ring-cream/12 focus-within:ring-cream/45">
                <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0 fill-none stroke-current stroke-[1.7] opacity-70">
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="m15.5 15.5 5 5" strokeLinecap="round" />
                </svg>
                <span className="sr-only">Search items</span>
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search items…"
                  className="w-full bg-transparent text-[14px] outline-none placeholder:text-cream/45 [&::-webkit-search-cancel-button]:hidden"
                />
              </label>
              <Dice onRoll={shuffle} />
            </div>
            <div className="mt-3 flex gap-1.5" role="group" aria-label="Category">
              {CATS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={cat === c.id}
                  onClick={() => setCat(c.id)}
                  className={`rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                    cat === c.id ? "bg-cream text-burgundy" : "text-cream/70 ring-1 ring-cream/20 hover:text-cream hover:ring-cream/50"
                  }`}
                >
                  {c.label}
                </button>
              ))}
              <span className="ml-auto self-center font-mono text-[10px] uppercase tracking-[0.18em] text-cream/45">{listed.length} pieces</span>
            </div>
            <div data-lenis-prevent className="outfit-scroll -mr-2 mt-1 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-2">
              {listed.length ? (
                <div className="grid grid-cols-2 gap-x-3 gap-y-5 pb-2">{listed.map((p) => tile(p, "grid"))}</div>
              ) : (
                <p className="pt-10 text-center font-serif text-[20px] italic text-cream/75">
                  No cotton matches “{query}”.{" "}
                  <button type="button" onClick={() => setQuery("")} className="font-sans text-[12px] not-italic uppercase tracking-[0.14em] underline underline-offset-4">
                    Clear
                  </button>
                </p>
              )}
            </div>
          </div>

          {/* ---------- stage ---------- */}
          <div ref={stage} className="relative z-10 h-[min(60svh,540px)] md:h-full">
            <div aria-hidden className="absolute inset-0 overflow-hidden rounded-[22px] bg-[#6d001b] ring-1 ring-cream/10">
              {/* one warm spotlight + floor pool */}
              <div className="absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_-8%,rgb(255_214_170/0.32),rgb(255_214_170/0.06)_55%,transparent_75%)]" />
              <div className="absolute inset-x-0 bottom-0 h-[24%] bg-gradient-to-b from-transparent to-wine/70" />
              <div className="absolute bottom-[4%] left-1/2 h-[16%] w-[70%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(255_200_160/0.22),transparent)]" />
              <div className="absolute inset-0 shadow-[inset_0_0_140px_40px_rgb(40_0_10/0.55)]" />
              {mode !== "empty" && (
                <p
                  key={no ?? "mix"}
                  className="outfit-in absolute inset-x-0 top-[6%] text-center font-display text-[clamp(120px,22vw,300px)] leading-none text-cream/[0.05]"
                >
                  {no ?? "MIX"}
                </p>
              )}
            </div>

            {/* shot on a model: the 5 looks + composites (same scale, contact shadow, floor reflection) */}
            {shots
              .filter((s) => warm || s.id === shotId)
              .map((s) => {
                const alt = `${getProduct(s.top.split(":")[0])!.name} and ${getProduct(s.bottom.split(":")[0])!.name}, shot on model ${s.model}`;
                return (
                  <div key={s.id} data-shot={s.id} className="invisible absolute inset-0 overflow-hidden rounded-[22px]">
                    <div data-figure className="absolute bottom-[7%] left-1/2 aspect-[300/860] h-[86%] -translate-x-1/2">
                      <div className="absolute -bottom-[1.2%] left-1/2 h-[3%] w-[90%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(25_0_6/0.75),transparent)]" />
                      <div className="absolute inset-x-0 top-full h-[26%] overflow-hidden opacity-20 [mask-image:linear-gradient(black,transparent)]">
                        <Image
                          src={s.src}
                          alt=""
                          width={300}
                          height={860}
                          sizes="(min-width: 768px) 260px, 180px"
                          className="absolute inset-x-0 top-0 h-[385%] w-full -scale-y-100 object-contain object-bottom"
                        />
                      </div>
                      <Image src={s.src} alt={alt} width={300} height={860} sizes="(min-width: 768px) 260px, 180px" className="relative size-full object-contain object-bottom" />
                    </div>
                  </div>
                );
              })}

            {/* empty stage */}
            <div ref={empty} className="invisible absolute inset-0 grid place-items-center px-6 text-center">
              <div>
                <svg viewBox="0 0 120 150" aria-hidden className="mx-auto h-[clamp(120px,22vh,190px)] w-auto fill-none stroke-cream/25 stroke-[1.2] [stroke-dasharray:4_5]">
                  <path d="M42 8c4 7 32 7 36 0l28 12 10 26-17 6v6H21v-6L4 46l10-26Z" />
                  <path d="M26 74h68l4 70H70l-10-46-10 46H22Z" />
                </svg>
                <p className="mt-6 font-display text-[clamp(30px,3.4vw,46px)] uppercase leading-[0.95]">
                  Pick a top.
                  <br />
                  Pick a bottom.
                </p>
                <p className="mt-3 font-serif text-[17px] italic text-cream/65">Only cotton allowed.</p>
              </div>
            </div>

            {/* flat-lay (pairs we haven't shot, or a single piece): the product cut-outs, stacked like an outfit */}
            <div ref={flat} className="invisible absolute inset-0">
              <div className="absolute bottom-[7%] left-1/2 aspect-[62/100] h-[84%] -translate-x-1/2">
                <div className={`absolute inset-x-0 top-[40%] h-[58%] rotate-[1.5deg] transition-[translate,scale] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] ${only ? "-translate-y-[30%] scale-[1.08]" : ""}`}>
                  {bottoms.map((p) => (
                    <div key={keyOf(p)} data-piece={keyOf(p)} className="invisible absolute inset-0 flex justify-center">
                      <Image
                        src={cutoutPath(p)}
                        alt={`${productOf(p).name}, ${p.colour}`}
                        data-flip-id={keyOf(p)}
                        width={320}
                        height={560}
                        sizes="(min-width: 768px) 260px, 170px"
                        className="h-full w-auto max-w-full object-contain drop-shadow-[0_22px_26px_rgb(25_0_6/0.55)]"
                      />
                    </div>
                  ))}
                </div>
                <div className={`absolute inset-x-0 top-[1%] h-[46%] -rotate-[2.5deg] transition-[translate,scale] duration-700 ease-[cubic-bezier(.2,.7,.2,1)] ${only ? "translate-y-[42%] scale-[1.22]" : ""}`}>
                  {tops.map((p) => (
                    <div key={keyOf(p)} data-piece={keyOf(p)} className="invisible absolute inset-0 flex justify-center">
                      <Image
                        src={cutoutPath(p)}
                        alt={`${productOf(p).name}, ${p.colour}`}
                        data-flip-id={keyOf(p)}
                        width={460}
                        height={520}
                        sizes="(min-width: 768px) 360px, 230px"
                        className="h-full w-auto max-w-full object-contain drop-shadow-[0_22px_26px_rgb(25_0_6/0.55)]"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* hotspots + line cards */}
            {shot && topPiece && bottomPiece ? (
              <div key={`l${shotId}`} className="pointer-events-none absolute bottom-[7%] left-1/2 aspect-[300/860] h-[86%] -translate-x-1/2 [&_button]:pointer-events-auto">
                {card(topPiece, 46, 27, "right")}
                {card(bottomPiece, 40, 64, "left")}
              </div>
            ) : mode === "flat" ? (
              <div key={`f${top}${bottom}`} className="pointer-events-none absolute bottom-[7%] left-1/2 aspect-[62/100] h-[84%] -translate-x-1/2 [&_button]:pointer-events-auto">
                {topPiece && card(topPiece, narrow ? 40 : 56, only ? 44 : 20, "right")}
                {bottomPiece && card(bottomPiece, 44, only ? 50 : 72, "left")}
              </div>
            ) : null}

            {/* corner info */}
            <div className="pointer-events-none absolute left-4 top-4 md:left-6 md:top-5">
              <p key={label} className="outfit-in font-mono text-[11px] uppercase tracking-[0.22em]">
                {label}
              </p>
              {sub && <p className="mt-1 font-serif text-[15px] italic text-cream/70">{sub}</p>}
            </div>
            <div className="absolute right-3 top-3 md:hidden">
              <Dice onRoll={shuffle} />
            </div>

            {/* rotate arrows at the feet: cycle the models */}
            {models.length > 1 && (
              <div className="absolute inset-x-0 bottom-[3%] flex justify-between px-3 md:bottom-[4%] md:px-[12%]">
                {([-1, 1] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => step(d)}
                    aria-label={d < 0 ? "Previous model" : "Next model"}
                    className="group grid size-12 place-items-center rounded-full text-cream/80 outline-none transition-colors hover:text-cream focus-visible:ring-2 focus-visible:ring-cream/60"
                  >
                    <svg viewBox="0 0 32 32" className={`size-8 fill-none stroke-current stroke-[1.6] transition-transform duration-500 ease-out ${d < 0 ? "-scale-x-100 group-hover:-rotate-12" : "group-hover:rotate-12"}`}>
                      <path d="M7 26C5 18 9 9 21 8" strokeLinecap="round" />
                      <path d="M16.5 3.5 21.5 8l-4.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ---------- pickers (mobile): swipe rows ---------- */}
        <div className="md:hidden">
          {(
            [
              ["Tops", tops],
              ["Bottoms", bottoms],
            ] as const
          ).map(([label, list]) => (
            <div key={label} className="mt-6">
              <p className="mb-3 flex justify-between font-mono text-[11px] uppercase tracking-[0.22em] text-cream/70">
                {label} <span className="text-cream/40">{String(list.length).padStart(2, "0")}</span>
              </p>
              <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
                {list.map((p) => tile(p, "row"))}
              </div>
            </div>
          ))}
        </div>

        {/* ---------- total bar (sticky on phones) ---------- */}
        <div className="sticky bottom-0 z-20 -mx-4 mt-6 px-3 pb-3 md:static md:mx-0 md:mt-6 md:px-0 md:pb-0">
          <div
            aria-live="polite"
            className={`pointer-events-none absolute -top-3 left-1/2 flex -translate-x-1/2 -translate-y-full items-center gap-2 whitespace-nowrap rounded-full bg-cream px-4 py-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-burgundy shadow-[0_14px_30px_-10px_rgb(0_0_0/0.5)] transition-[opacity,translate] duration-400 ${
              added ? "opacity-100" : "translate-y-[-60%] opacity-0"
            }`}
          >
            {added > 0 && (
              <>
                <svg viewBox="0 0 12 12" aria-hidden className="size-3.5 fill-none stroke-current stroke-2">
                  <path d="M2.5 6.2 5 8.5l4.5-5" />
                </svg>
                Full look added · size M
              </>
            )}
          </div>
          <div className="glass flex items-center gap-3 rounded-[20px]! bg-[#2b040b]! p-3 pl-4 md:bg-wine/40! md:gap-6 md:p-4 md:pl-7">
            <dl className="grid min-w-0 flex-1 gap-1 md:flex md:items-center md:gap-6">
              {[topPiece, bottomPiece].map((p, i) => (
                <div key={i} className="flex min-w-0 items-baseline gap-2 md:block">
                  <dt className="hidden font-mono text-[10px] uppercase tracking-[0.2em] text-cream/50 md:block">{i ? "Bottom" : "Top"}</dt>
                  <dd className="flex min-w-0 items-baseline gap-2 text-[12px] font-semibold uppercase tracking-[0.08em] md:mt-1 md:text-[14px]">
                    {p ? (
                      <>
                        <Link href={`/product/${p.slug}`} data-cursor="View" className="truncate underline decoration-cream/0 underline-offset-4 transition-[text-decoration-color] hover:decoration-cream/60">
                          {productOf(p).name}
                        </Link>
                        <span className="shrink-0 font-mono text-[11px] font-normal normal-case tracking-normal text-cream/60 md:text-[12px]">{formatPrice(productOf(p).price)}</span>
                      </>
                    ) : (
                      <span className="truncate font-normal normal-case tracking-normal text-cream/45 italic font-serif text-[14px] md:text-[16px]">Pick a {i ? "bottom" : "top"}</span>
                    )}
                  </dd>
                </div>
              ))}
              <div className="flex items-baseline gap-2 md:ml-auto md:block md:text-right">
                <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-cream/50">Total</dt>
                <dd className="font-display text-[22px] leading-none md:mt-1 md:text-[34px]">
                  <span ref={totalEl}>{formatPrice(total)}</span>
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={addLook}
              disabled={!topPiece || !bottomPiece}
              title={!topPiece || !bottomPiece ? "Pick a top and a bottom" : undefined}
              className="group relative h-12 shrink-0 overflow-hidden rounded-full bg-cream px-5 text-[12px] font-semibold uppercase tracking-[0.14em] text-burgundy outline-none transition-[transform,opacity] active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-cream focus-visible:ring-offset-2 focus-visible:ring-offset-burgundy disabled:pointer-events-none disabled:opacity-35 md:h-14 md:px-8 md:text-[13px]"
            >
              <span aria-hidden className="absolute inset-0 translate-y-[101%] bg-wine transition-transform duration-500 ease-[cubic-bezier(.7,0,.2,1)] group-hover:translate-y-0" />
              <span className="relative transition-colors duration-500 group-hover:text-cream">Add full look</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
