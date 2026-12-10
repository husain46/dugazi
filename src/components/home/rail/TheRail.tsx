"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import Grain from "@/components/Grain";
import Piece from "@/components/rail/Piece";
import { useRail } from "@/components/rail/useRail";
import type { RailItem } from "@/lib/rail";
import { finePointer, reducedMotion } from "@/lib/motion";
import { near } from "@/lib/near";

const DROP = [0, 16, -6, 10, -12, 6, 18, -4]; // px: hooks hang at slightly different heights

/**
 * "The rail" (home, after Make your outfit): a dark gallery. Every piece hangs from the ceiling on a thin steel wire
 * and a stainless-steel hook hanger, under its own spot. Desktop: drag the rail (momentum, rubber-band ends;
 * trackpad sideways scroll works too). Touch: native swipe row; tap shows the tag, tap again opens the piece.
 */
export default function TheRail({ items }: { items: RailItem[] }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const title = useRef<HTMLDivElement>(null);
  const { onHot, sway, block } = useRail(root, items);

  /* the ceiling track sits under the title block, so no wire crosses the heading */
  useEffect(() => {
    const sec = root.current!;
    const t = title.current!;
    const ro = new ResizeObserver(() => sec.style.setProperty("--ceil", `${Math.round(t.offsetTop + t.offsetHeight + 22)}px`));
    ro.observe(t);
    return () => ro.disconnect();
  }, []);

  /* desktop drag rail: whole pieces at rest (the column width is fitted so exactly N columns fill the view, so the
     next piece starts past the edge); a throw glides on and settles on a column, so no piece is left cut */
  useEffect(() => near(root.current, () => {
    const st = stage.current!;
    const tr = track.current!;
    if (!finePointer()) return;
    let x = 0,
      vel = 0,
      min = 0,
      max = 0,
      col = 1,
      target: number | null = null;
    let down = false,
      moved = false,
      sx = 0,
      sxStart = 0,
      lastX = 0,
      lastT = 0;
    const still = reducedMotion();
    const snap = (v: number) => Math.min(max, Math.max(min, max - Math.round((max - v) / col) * col));
    const measure = () => {
      const pad = parseFloat(getComputedStyle(tr.firstElementChild!).paddingLeft) || 0;
      const avail = st.clientWidth - 2 * pad;
      const n = Math.max(1, Math.min(items.length, Math.round(avail / (st.clientHeight * 0.38))));
      col = avail / n;
      tr.style.setProperty("--col", `${col.toFixed(2)}px`);
      const over = items.length * col + 2 * pad - st.clientWidth;
      max = over > 0.5 ? 0 : -over / 2;
      min = over > 0.5 ? -over : max;
      x = snap(x);
      paint();
    };
    const paint = () => {
      tr.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
      if (bar.current) bar.current.style.transform = `scaleX(${min < max ? (max - x) / (max - min) : 1})`;
    };
    const tick = (_: number, ms: number) => {
      const dt = Math.min(ms, 50) / 1000;
      if (!down && target !== null) {
        x += (target - x) * (1 - Math.exp(-dt * 5.5)); // eases out into the column
        if (Math.abs(target - x) < 0.4) {
          x = target;
          target = null;
        }
      }
      paint();
      if (!down && target === null) gsap.ticker.remove(tick);
    };
    const run = () => {
      gsap.ticker.remove(tick);
      gsap.ticker.add(tick);
    };
    const rubber = (v: number) => (v > max ? max + (v - max) * 0.35 : v < min ? min + (v - min) * 0.35 : v);

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || e.pointerType !== "mouse") return;
      down = true;
      moved = false;
      sx = e.clientX;
      sxStart = x;
      lastX = e.clientX;
      lastT = performance.now();
      vel = 0;
      target = null;
      run();
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      if (!moved && Math.abs(e.clientX - sx) > 5) {
        moved = true;
        st.setPointerCapture(e.pointerId);
        st.dataset.dragging = "";
      }
      if (!moved) return;
      x = rubber(sxStart + e.clientX - sx);
      const now = performance.now();
      const v = ((e.clientX - lastX) / Math.max(1, now - lastT)) * 1000;
      vel = vel * 0.6 + v * 0.4;
      lastX = e.clientX;
      lastT = now;
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      delete st.dataset.dragging;
      if (moved) {
        block.current = true; // swallow the click that follows the drag
        setTimeout(() => (block.current = false), 0);
      }
      if (performance.now() - lastT > 90) vel = 0;
      if (moved) sway.current?.push(Math.max(-60, Math.min(60, -vel * 0.02))); // pieces swing against the throw
      target = snap(x + vel / 3.2); // where the throw would coast to, then the nearest whole column
      if (still) x = target;
      run();
    };
    let wheelEnd = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || min === max) return;
      e.preventDefault();
      x = Math.min(max + 40, Math.max(min - 40, x - e.deltaX));
      target = null;
      paint();
      clearTimeout(wheelEnd);
      wheelEnd = window.setTimeout(() => {
        target = snap(x);
        run();
      }, 140);
    };
    st.addEventListener("pointerdown", onDown);
    st.addEventListener("pointermove", onMove);
    st.addEventListener("pointerup", onUp);
    st.addEventListener("pointercancel", onUp);
    st.addEventListener("wheel", onWheel, { passive: false });
    const ro = new ResizeObserver(measure);
    ro.observe(st);
    ro.observe(tr);
    return () => {
      gsap.ticker.remove(tick);
      clearTimeout(wheelEnd);
      ro.disconnect();
      st.removeEventListener("pointerdown", onDown);
      st.removeEventListener("pointermove", onMove);
      st.removeEventListener("pointerup", onUp);
      st.removeEventListener("pointercancel", onUp);
      st.removeEventListener("wheel", onWheel);
    };
  }), [sway, block, items.length]);

  return (
    <section
      ref={root}
      id="the-rail"
      aria-labelledby="rail-title"
      className="cv-flow rail rail-wall relative z-[2] -mt-8 overflow-hidden rounded-t-[32px] text-cream [--S:clamp(640px,92svh,860px)] md:[--S:clamp(680px,100svh,1040px)]"
      style={
        {
          "--hook-base": "max(calc(var(--ceil, 0px) + var(--S) * 0.07), calc(var(--S) * 0.36))",
          "--top-h": "calc(var(--S) * 0.28)",
          "--bottom-h": "calc(var(--S) * 0.37)",
          "--floor-y": "calc(var(--S) * 0.82)",
        } as CSSProperties
      }
    >
      {/* ceiling track + floor */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-[10px] bg-gradient-to-b from-black/70 to-transparent" />
      <div aria-hidden className="rail-floor absolute inset-x-0 bottom-0 top-[var(--floor-y)]" />

      {/* ceiling track (under the title): the wires and spots hang from it */}
      <div aria-hidden className="rail-ceiling absolute inset-x-0 top-[var(--ceil,0px)] z-[1]" />

      <div ref={title} className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-6 px-5 pt-[clamp(96px,11vh,128px)] md:px-[6vw]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.24em] text-cream/60">The rail · RECORD 03</p>
          <h2 id="rail-title" className="mt-2 font-display text-[clamp(52px,7vw,104px)] uppercase leading-[0.86]">
            The rail
          </h2>
          <p className="mt-2 font-serif text-[clamp(18px,1.8vw,26px)] italic text-cream/80">Every piece, 100% cotton.</p>
        </div>
        <Link
          href="/shop"
          className="pointer-events-auto group mt-6 flex items-center gap-3 rounded-full px-1 py-2 font-mono text-[11px] uppercase tracking-[0.22em] text-cream outline-none focus-visible:ring-2 focus-visible:ring-cream/60"
        >
          View all
          <span className="grid size-10 place-items-center rounded-full ring-1 ring-cream/40 transition-colors duration-300 group-hover:bg-cream group-hover:text-burgundy">
            <svg viewBox="0 0 16 16" aria-hidden className="size-3.5 fill-none stroke-current stroke-[1.6]">
              <path d="M2 8h11M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </Link>
      </div>

      {/* the rail */}
      <div
        ref={stage}
        data-cursor="Drag"
        data-lenis-prevent-touch
        className="cv rail-stage relative h-[var(--S)] select-none overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] md:overflow-hidden md:[touch-action:pan-y] [&::-webkit-scrollbar]:hidden max-md:snap-x max-md:snap-mandatory"
      >
        {/* the drag moves this wrapper: a moved element restyles its direct children, so it has just one */}
        <div ref={track} className="w-max will-change-transform [--col:84vw] md:[--col:calc(var(--S)*0.34)]">
          <div className="flex w-max px-[8vw] md:px-0">
            {items.map((it, i) => (
              <Piece
                key={it.id}
                item={it}
                wire
                onHot={onHot}
                className="snap-center"
                style={{ "--hook-y": `calc(var(--hook-base) + ${DROP[i % DROP.length]}px)` } as CSSProperties}
              />
            ))}
          </div>
        </div>
      </div>

      {/* progress + hint (desktop) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-[clamp(20px,4vh,40px)] z-30 hidden items-center gap-5 px-[6vw] font-mono text-[10px] uppercase tracking-[0.24em] text-cream/45 md:flex"
      >
        <span>Drag</span>
        <span className="relative h-px flex-1 bg-cream/15">
          <span ref={bar} className="absolute inset-0 origin-left scale-x-0 bg-tan will-change-transform" />
        </span>
        <span>{String(items.length).padStart(2, "0")} pieces</span>
      </div>
      <p
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-5 z-30 text-center font-mono text-[10px] uppercase tracking-[0.24em] text-cream/45 md:hidden"
      >
        Swipe · tap a piece for its tag
      </p>
      <Grain absolute opacity={0.07} />
    </section>
  );
}
