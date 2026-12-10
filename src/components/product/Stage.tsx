"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Grain from "@/components/Grain";
import Steel from "@/components/rail/Steel";
import PriceTag from "@/components/ui/PriceTag";
import Scramble from "@/components/ui/Scramble";
import SlashLabel from "@/components/ui/SlashLabel";
import { formatPrice } from "@/data/products";
import { reducedMotion } from "@/lib/motion";
import type { ProductView } from "@/lib/product";
import Hanger, { Silhouette } from "./Hanger";
import { createTurn, type Place, type Turn, type View } from "./turn";

gsap.registerPlugin(ScrollTrigger);

/** Close-up at a key angle. u/v/s: centre + size in figure units (head → feet = 1, centre line = 0). `back` = the
 *  same box on the studio back shot (card mode), in that picture's units. */
type Zoom = { key: number; label: string; u: number; v: number; s: number; y: number; back?: { u: number; v: number; s: number }; weave?: boolean };

const zoomsFor = (p: ProductView): Zoom[] => {
  if (p.turn.mode === "hang") return []; // no photo yet: nothing real to zoom into
  const card = p.turn.mode === "card";
  const hasBack = !card || (p.turn.mode === "card" && !!p.turn.back);
  const keys = card ? (hasBack ? [20, 55, 180, 330] : [25, 100, 250]) : [25, 80, 180, 290];
  const top = p.kind === "top";
  const list: Omit<Zoom, "key">[] = top
    ? [
        { label: "Chest", u: 0.035, v: 0.25, s: 0.15, y: 0.17 },
        { label: "Collar stitching", u: 0, v: 0.165, s: 0.1, y: 0.13 },
        ...(hasBack ? [{ label: p.backPrint ? "Back print" : "Back", u: 0, v: 0.28, s: 0.2, y: 0.2, back: { u: 0, v: 0.42, s: 0.5 } }] : []),
        { label: `Fabric weave · ${p.gsm} GSM`, u: -0.02, v: 0.37, s: 0.065, y: 0.42, weave: true },
      ]
    : [
        { label: "Waistband", u: 0, v: 0.47, s: 0.13, y: 0.2 },
        { label: "Leg + side seam", u: 0.02, v: 0.64, s: 0.16, y: 0.3 },
        ...(hasBack ? [{ label: p.turn.mode === "card" && p.turn.back ? p.turn.back.label.split(" · ")[0] : "Back", u: 0, v: 0.52, s: 0.2, y: 0.22, back: { u: 0, v: 0.32, s: 0.5 } }] : []),
        { label: `Fabric weave · ${p.gsm} GSM`, u: 0.03, v: 0.7, s: 0.065, y: 0.42, weave: true },
      ];
  return list.slice(0, keys.length).map((z, i) => ({ ...z, key: keys[i] }));
};

type L = { W: number; H: number; mobile: boolean; still: boolean; place: Place; box: number };
function layout(W: number, H: number): L {
  const mobile = W < 768;
  const still = reducedMotion();
  if (mobile) {
    const feet = H * 0.84;
    return { W, H, mobile, still, place: { cx: W / 2, feet, h: Math.min(H * 0.58, feet - 190) }, box: Math.round(Math.min(W * 0.34, 150)) };
  }
  const feet = H * 0.9;
  // head clear of the header (~100 px)
  return { W, H, mobile, still, place: { cx: W / 2, feet, h: Math.min(H * 0.76, feet - 112) }, box: Math.round(Math.min(H * 0.22, 230)) };
}

const median = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];
const FRAME_AR = 1216 / 684; // desktop turntable frame; phone frames are its centre `mobileWindow`
/** CSS for the SSR poster: the same fit as turn.ts paint() (median person box → place), with layout()'s place
 *  written in svh: phones feet 84svh, h = min(58svh, feet − 190px); desktop feet 90svh, h = min(76svh, feet − 112px). */
function posterFor(p: ProductView) {
  if (p.turn.mode !== "frames") return null;
  const d = p.turn.data;
  const b = d.boxes ?? [[0.4, 0.03, 0.6, 0.98]];
  const H0 = median(b.map((x) => x[3] - x[1]));
  const Y1 = median(b.map((x) => x[3]));
  const cx = (win: number) => (median(b.map((x) => (x[0] + x[2]) / 2)) - (1 - win) / 2) / win;
  const vars = {
    "--kh": (1 / H0).toFixed(4),
    "--kt": (Y1 / H0).toFixed(4),
    "--kx": ((cx(1) * FRAME_AR) / H0).toFixed(4),
    "--kxm": ((cx(d.mobileWindow) * FRAME_AR * d.mobileWindow) / H0).toFixed(4),
  } as CSSProperties;
  return { base: d.base, vars };
}

const ang = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/**
 * The product stage (scroll-pinned): dark moody studio, the model wearing the piece, name scramble + slash labels,
 * a cream tag hanging from a steel hook with an arrow to the garment. Scroll turns him 360° (rotate arrows at his
 * feet), zoom boxes pop out at key angles, then burgundy floods up from the floor into the buy view (next section).
 * Reduced motion: no pin, the static front.
 */
export default function Stage({ p }: { p: ProductView }) {
  const root = useRef<HTMLElement>(null);
  const sticky = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const onResize = useRef<() => void>(() => {});
  const card = useRef<HTMLDivElement>(null);
  const [l, setL] = useState<L | null>(null);
  const lRef = useRef<L | null>(null);
  const zooms = useMemo(() => zoomsFor(p), [p]);
  const cw = p.colourways.find((c) => c.colour === p.colour)!;
  const model = cw.model;
  const mode = p.turn.mode;
  const poster = useMemo(() => posterFor(p), [p]);

  useLayoutEffect(() => {
    const el = sticky.current!;
    const fit = () => {
      const v = layout(el.clientWidth, el.clientHeight);
      lRef.current = v;
      setL(v);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const measured = !!l;
  const still = !!l?.still;
  const mobile = !!l?.mobile;
  // wired once per product (+ when crossing the phone breakpoint); sizes come from lRef, resizes call onResize
  useEffect(() => {
    if (!measured) return;
    const st = sticky.current!;
    const q = (s: string) => [...st.querySelectorAll<HTMLElement>(s)];
    let turn: Turn | null = null;
    if ((p.turn.mode === "frames" || p.turn.mode === "sides") && host.current) {
      turn = createTurn(host.current, p.turn.data, () => lRef.current!.place, { mobile });
    }
    const feather = () => {
      const r = turn?.frame?.();
      if (!r || !turn) return;
      // fade the frame's edges into the stage (frames carry their own studio)
      const fx = `linear-gradient(90deg, transparent ${r.x}px, #000 ${r.x + r.w * 0.2}px, #000 ${r.x + r.w * 0.8}px, transparent ${r.x + r.w}px)`;
      const fy = `linear-gradient(180deg, transparent ${r.y}px, #000 ${r.y + r.h * 0.12}px, #000 ${r.y + r.h * 0.8}px, transparent ${r.y + r.h}px)`;
      turn.canvas.style.maskImage = `${fx}, ${fy}`;
      turn.canvas.style.maskComposite = "intersect";
    };

    // zoom boxes: each has a canvas; drawn only while showing, and only when the picture changed
    const boxes = q("[data-zoom]").map((el) => {
      const c = el.querySelector("canvas")!;
      return { el, c, ctx: c.getContext("2d")!, last: null as unknown, line: [...st.querySelectorAll<SVGElement>(`[data-zline="${el.dataset.zoom}"]`)] };
    });
    const sizeBoxes = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
      boxes.forEach((b) => {
        b.c.width = b.c.height = Math.round(lRef.current!.box * dpr);
        b.last = null;
      });
    };
    sizeBoxes();
    const front = card.current?.querySelector<HTMLImageElement>("[data-front]") ?? null;
    const back = card.current?.querySelector<HTMLImageElement>("[data-back]") ?? null;
    const cardView = (backSide: boolean): View | null => {
      const im = backSide ? back : front;
      if (!im?.complete || !im.naturalWidth) return null;
      return { src: im, cx: im.naturalWidth / 2, top: 0, h: im.naturalHeight };
    };
    const drawZoom = (b: (typeof boxes)[number], z: Zoom, deg: number) => {
      const backSide = mode === "card" && !!z.back && Math.cos((deg * Math.PI) / 180) < 0;
      const v = mode === "card" ? cardView(backSide) : turn?.view();
      if (!v) return;
      const key = mode === "sides" ? deg : v.src;
      if (b.last === key) return;
      b.last = key;
      const r = backSide && z.back ? z.back : z;
      const size = r.s * v.h;
      const sx = v.cx + r.u * v.h - size / 2;
      const sy = v.top + r.v * v.h - size / 2;
      b.ctx.save();
      b.ctx.filter = "url(#dz-sharpen) contrast(1.06) saturate(1.05)";
      b.ctx.clearRect(0, 0, b.c.width, b.c.height);
      b.ctx.fillStyle = "#1a0c0f";
      b.ctx.fillRect(0, 0, b.c.width, b.c.height);
      b.ctx.drawImage(v.src, sx, sy, size, size, 0, 0, b.c.width, b.c.height);
      b.ctx.restore();
    };

    const counter = st.querySelector<HTMLElement>("[data-deg]");
    const tag = q("[data-tag-group]");
    const flood = st.querySelector<HTMLElement>("[data-flood]");
    const hint = q("[data-turn-hint]");
    let lastDeg = -1;
    let settle = 0;
    let lastT = performance.now();
    const update = (pr: number) => {
      const rot = clamp01((pr - 0.04) / 0.78);
      const deg = still ? 0 : rot * 360;
      const now = performance.now();
      const speed = ((deg - lastDeg) / Math.max(1, now - lastT)) * 1000;
      lastT = now;
      if (deg !== lastDeg) {
        lastDeg = deg;
        turn?.draw(deg, speed);
        // the side smear follows scroll speed: once scrolling stops, draw it sharp
        clearTimeout(settle);
        if (mode === "sides") settle = window.setTimeout(() => turn?.draw(deg, 0), 140);
        if (card.current) {
          const t = (deg * Math.PI) / 180;
          const hasBack = mode === "card" && p.turn.mode === "card" && !!p.turn.back;
          // dwell on the front and back, pass quickly through edge-on (like the photo turn)
          const y = mode === "hang" || !hasBack ? 18 * Math.sin(t) : deg - (0.3 * Math.sin(2 * t) * 180) / Math.PI;
          card.current.style.transform = `rotateY(${y.toFixed(2)}deg)`;
          st.toggleAttribute("data-backside", hasBack && Math.cos(t) < 0);
          st.toggleAttribute("data-soon", !hasBack && mode === "card" && ang(deg, 180) < 60);
        }
        if (counter) counter.textContent = `${String(Math.round(deg) % 360).padStart(3, "0")}°`;
      }
      // zoom boxes pop out near their key angle (phones: only the nearest one)
      const ks = zooms.map((z) => (rot > 0 && rot < 1 ? clamp01(1 - ang(deg, z.key) / 34) : 0));
      const best = ks.indexOf(Math.max(...ks));
      boxes.forEach((b, i) => {
        const k = mobile && i !== best ? 0 : ks[i];
        const e = k > 0 ? gsap.parseEase("back.out(1.6)")(clamp01(k * 1.6)) : 0;
        b.el.style.opacity = String(clamp01(k * 2.2));
        b.el.style.transform = `scale(${(0.55 + 0.45 * e).toFixed(3)})`;
        b.el.style.visibility = k > 0 ? "visible" : "hidden";
        b.line.forEach((x) => (x.style.opacity = String(clamp01(k * 2.2))));
        if (k > 0) drawZoom(b, zooms[i], deg);
      });
      const tagOut = clamp01(rot * 14);
      tag.forEach((t) => (t.style.opacity = String(1 - tagOut)));
      hint.forEach((h) => (h.style.opacity = String(1 - clamp01((pr - 0.8) * 10))));
      if (flood) flood.style.transform = `translate3d(0, ${((1 - clamp01((pr - 0.84) / 0.15)) * 102).toFixed(2)}%, 0)`;
    };

    let st0: ScrollTrigger | null = null;
    if (!still) {
      st0 = ScrollTrigger.create({ trigger: root.current, start: "top top", end: "bottom bottom", onUpdate: (s) => update(s.progress) });
    }
    update(st0?.progress ?? 0);
    turn?.ready.then(() => {
      feather();
      st.querySelector<HTMLElement>("[data-poster]")?.remove();
      update(st0?.progress ?? 0);
    });
    let ready = false;
    const done = () => {
      if (ready) return;
      ready = true;
      st.setAttribute("data-in", "");
      window.dispatchEvent(new Event("dz:stage-ready"));
    };
    (turn ? turn.ready : front ? front.decode().catch(() => {}) : Promise.resolve()).then(done);
    const t = setTimeout(done, 900);
    onResize.current = () => {
      turn?.resize();
      feather();
      sizeBoxes();
      lastDeg = -1;
      update(st0?.progress ?? 0);
    };
    return () => {
      clearTimeout(t);
      clearTimeout(settle);
      onResize.current = () => {};
      st0?.kill();
      turn?.destroy(); // frames released / GL context lost
    };
  }, [measured, mobile, p, mode, still, zooms]);
  useEffect(() => onResize.current(), [l]);

  const P = l?.place;
  const fw = P ? P.h * 0.34 : 0; // approx. figure width
  const chest = P ? { x: P.cx + P.h * 0.05, y: P.feet - P.h * (p.kind === "top" ? 0.7 : 0.42) } : null;
  const tagX = P && l ? (l.mobile ? l.W - 64 : Math.min(P.cx + P.h * 0.42, l.W - 120)) : 0;
  const tagTop = l?.mobile ? 184 : 104; // phones: below the name block
  const labels = [
    { parts: ["100% cotton", `${p.gsm} GSM`] },
    { parts: p.drop === "RECORD 03" ? ["RECORD 03", "SS '26"] : ["SS '26", `${p.fit} fit`] },
    { parts: ["Preshrunk", "Made in India"] },
  ];
  // label anchors: [x, y, side] — left labels end at x, right labels start at x
  const lab = P && l
    ? l.mobile
      ? [
          [14, P.feet - P.h * 0.66, "l"],
          [l.W - 14, P.feet - P.h * 0.4, "r"],
          [14, P.feet - P.h * 0.2, "l"],
        ]
      : [
          [P.cx - fw * 0.75, P.feet - P.h * 0.74, "r"],
          [P.cx - fw * 0.62, P.feet - P.h * 0.95, "r"],
          [P.cx + fw * 0.7, P.feet - P.h * 0.2, "l"],
        ]
    : [];

  return (
    <section
      ref={root}
      data-product-stage={p.slug}
      aria-label={`${p.name}, 360° view`}
      className="relative bg-nero"
      style={{ height: still ? "100svh" : "var(--pin)" } as CSSProperties}
    >
      <style>{`[data-product-stage]{--pin:560svh}@media (max-width:767px){[data-product-stage]{--pin:330svh}}`}</style>
      <div ref={sticky} data-morph-target className="pdp-stage sticky top-0 h-svh overflow-hidden text-cream">
        {/* studio: nero, deep burgundy glow behind him, one warm spot, a floor */}
        <div aria-hidden className="absolute inset-0" style={{ background: P ? `radial-gradient(${P.h * 0.75}px ${P.h * 0.62}px at ${P.cx}px ${P.feet - P.h * 0.55}px, rgb(128 0 32 / 0.55), rgb(75 10 20 / 0.28) 55%, transparent 80%), radial-gradient(${P.h * 0.5}px ${P.h * 0.07}px at ${P.cx}px ${P.feet}px, rgb(255 200 160 / 0.12), transparent)` : undefined }} />
        {/* floor: same line as layout() (84% phones / 90% desktop) before the first measure, so nothing shifts */}
        <div aria-hidden className="absolute inset-x-0 bottom-0 top-[84%] bg-gradient-to-b from-black/0 via-black/40 to-black/70 md:top-[90%]" style={P ? { top: P.feet } : undefined} />

        {(mode === "frames" || mode === "sides") && (
          <div ref={host} aria-hidden className="absolute inset-0">
            {poster && (
              // frame 1 in server HTML, placed by CSS exactly where the turn draws it: the model shows before any JS
              // (and is the page's first big paint); hidden once the canvas has drawn
              <picture data-poster>
                <source media="(max-width: 767px)" srcSet={`${poster.base}/m/frame_001.webp`} width={534} height={684} />
                <img src={`${poster.base}/frame_001.webp`} width={1216} height={684} alt="" fetchPriority="high" decoding="async" className="pdp-poster absolute max-w-none" style={poster.vars} />
              </picture>
            )}
          </div>
        )}

        {(mode === "card" || mode === "hang") && P && (
          <div className="absolute" style={{ left: P.cx, top: P.feet - P.h, height: P.h, width: 0, perspective: 1400 }}>
            <div ref={card} className="pdp-card absolute inset-y-0 left-0 will-change-transform [transform-style:preserve-3d]">
              {mode === "card" && model ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element -- full-body cut-out, sized to the stage */}
                  <img data-front src={model.src} alt={`Model wearing the ${p.name}`} className="absolute top-0 h-full w-auto max-w-none -translate-x-1/2 [backface-visibility:hidden] drop-shadow-[0_30px_40px_rgb(0_0_0/0.55)]" />
                  {/* eslint-disable-next-line @next/next/no-img-element -- reflection of the same cut-out */}
                  <img aria-hidden src={model.src} alt="" className="pdp-reflect absolute top-full h-full w-auto max-w-none -translate-x-1/2 [backface-visibility:hidden]" />
                  {p.turn.mode === "card" && p.turn.back && (
                    <div className="absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)]">
                      <Hanger
                        src={p.turn.back.src}
                        aspect={p.turn.back.w / p.turn.back.h}
                        kind={p.kind}
                        hang={p.turn.back.hang}
                        height={`${(P.h * (p.kind === "top" ? 0.36 : 0.52)).toFixed(1)}px`}
                        style={{ left: 0, top: P.h * 0.08 }}
                      />
                      {/* eslint-disable-next-line @next/next/no-img-element -- hidden source for the back zoom crop */}
                      <img data-back src={p.turn.back.src} alt="" aria-hidden className="hidden" />
                    </div>
                  )}
                </>
              ) : (
                <div className="pdp-hang absolute left-0 top-0">
                  <span aria-hidden className="absolute left-0 w-px -translate-x-1/2 bg-gradient-to-b from-transparent to-[#c9ced5]" style={{ top: -(P.feet - P.h), height: P.feet - P.h + P.h * 0.12 }} />
                  <Hanger aspect={p.kind === "top" ? 200 / 220 : 200 / 220} kind={p.kind} height={`${(P.h * (p.kind === "top" ? 0.5 : 0.7)).toFixed(1)}px`} style={{ left: 0, top: P.h * 0.12 }}>
                    <Silhouette kind={p.kind} fill={cw.swatch} />
                  </Hanger>
                </div>
              )}
            </div>
          </div>
        )}

        {/* thin connector lines + zoom boxes */}
        {P && l && chest && (
          <>
            <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
              {zooms.map((z, i) => {
                const bx = l.mobile ? l.W - l.box - 14 : Math.min(P.cx + fw * 0.95, l.W - l.box - 40);
                const by = l.mobile ? 200 : l.H * z.y;
                const tx = P.cx + z.u * P.h;
                const ty = P.feet - P.h + z.v * P.h;
                return <path key={z.key} data-zline={i} d={`M${tx} ${ty}L${bx} ${by + l.box / 2}`} stroke="rgb(255 243 214 / 0.55)" strokeWidth="1" fill="none" opacity="0" />;
              })}
              {zooms.map((z, i) => (
                <circle key={`c${z.key}`} data-zline={i} cx={P.cx + z.u * P.h} cy={P.feet - P.h + z.v * P.h} r="3" fill="var(--color-cream)" opacity="0" />
              ))}
            </svg>
            {zooms.map((z, i) => {
              const bx = l.mobile ? l.W - l.box - 14 : Math.min(P.cx + fw * 0.95, l.W - l.box - 40);
              const by = l.mobile ? 200 : l.H * z.y;
              return (
                <figure key={z.key} data-zoom={i} className="pdp-zoom absolute m-0 origin-left" style={{ left: bx, top: by, width: l.box, height: l.box, visibility: "hidden", opacity: 0 }}>
                  <canvas className="size-full rounded-[4px] ring-1 ring-cream/70" />
                  {z.weave && <span aria-hidden className="pdp-weave absolute inset-0 rounded-[4px]" />}
                  <span aria-hidden className="absolute -left-1.5 -top-1.5 size-3 border-l border-t border-cream" />
                  <span aria-hidden className="absolute -bottom-1.5 -right-1.5 size-3 border-b border-r border-cream" />
                  <figcaption className="absolute left-0 top-full mt-2 whitespace-nowrap font-mono max-md:left-auto max-md:right-0 text-[10px] uppercase tracking-[0.2em] text-cream/85">
                    {String(i + 1).padStart(2, "0")} / {z.label}
                  </figcaption>
                </figure>
              );
            })}
          </>
        )}

        {/* slash labels */}
        {lab.map(([x, y, side], i) => (
          <div
            key={i}
            className={`pdp-in pointer-events-none absolute w-max whitespace-nowrap ${side === "r" ? "-translate-x-full" : ""}`}
            style={{ left: x as number, top: y as number, transitionDelay: `${0.5 + i * 0.12}s` } as CSSProperties}
          >
            <SlashLabel parts={labels[i].parts} className="bg-nero/40 text-[10px] text-cream/90 backdrop-blur-[2px] md:text-[11px]" />
          </div>
        ))}
        {P && (
          <div className="pdp-soon pointer-events-none absolute -translate-x-1/2" style={{ left: P.cx, top: P.feet - P.h * 1.04 }}>
            <SlashLabel parts={["Back view", "coming soon"]} className="text-tan" />
          </div>
        )}

        {/* name + meta */}
        <div className="absolute inset-x-4 top-[92px] z-10 md:inset-x-auto md:bottom-[10svh] md:left-[6vw] md:top-auto md:max-w-[34vw]">
          <p className="pdp-in font-mono text-[10px] uppercase tracking-[0.24em] text-tan md:text-[11px]">
            {p.drop} · {p.category} · {p.fit}
          </p>
          <h1 className="mt-2 font-display text-[clamp(38px,6vw,104px)] uppercase leading-[0.88]">
            <Scramble text={p.name} duration={1100} replayOnHover={false} />
          </h1>
          <p className="pdp-in mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[12px] uppercase tracking-[0.12em] text-cream/85 md:text-[13px]" style={{ transitionDelay: "0.3s" }}>
            <span className="text-cream">{formatPrice(p.price)}</span>
            <span>{p.gsm} GSM</span>
            <span>{p.colours.join(" / ")}</span>
          </p>
        </div>

        {/* cream tag on a string from a steel hook, arrow to the garment */}
        {P && l && chest && (
          <div data-tag-group className="pointer-events-none absolute inset-0 z-10">
            <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
              <path
                className="pdp-arrow"
                d={`M${tagX - (l.mobile ? 50 : 72)} ${tagTop + (l.mobile ? 150 : 205)}Q${(tagX + chest.x) / 2} ${chest.y - 50} ${chest.x + 16} ${chest.y}`}
                fill="none"
                stroke="var(--color-cream)"
                strokeWidth="1.2"
                pathLength={1}
              />
              <path className="pdp-arrow-head" d={`M${chest.x + 16} ${chest.y}l11 -3M${chest.x + 16} ${chest.y}l8 8`} stroke="var(--color-cream)" strokeWidth="1.2" fill="none" />
            </svg>
            <div className="absolute" style={{ left: tagX, top: 0 }}>
              <span aria-hidden className="absolute left-0 top-0 w-px bg-gradient-to-b from-transparent to-[#c9ced5]" style={{ height: tagTop - 8, translate: "-50% 0" }} />
              <div className="pdp-tag absolute left-0" style={{ top: tagTop - 8 }}>
                {/* drop-in on .pdp-tag, breathing on this inner pivot: one transform animation per element, so
                    both run on the compositor (two on one element pinned every frame to the main thread) */}
                <div className="pdp-tag-idle absolute left-0 top-0">
                {/* the rail's steel hook (clip hanger cropped to its hook), contact point on the pivot */}
                <span className="absolute left-0 top-0 block w-[220px] -translate-x-[116.6px] -translate-y-[16.5px]">
                  <Steel type="clip" className="block h-auto w-full [clip-path:inset(0_40%_36%_44%)]" />
                </span>
                <div className="absolute left-[-6.6px] top-[36px] -translate-x-1/2">
                  <span aria-hidden className="mx-auto block w-px bg-tan" style={{ height: l.mobile ? 22 : 34 }} />
                  <PriceTag price={p.price} name={p.name} meta={`${p.gsm} GSM · cotton`} className={`-mt-[9px] origin-top ${l.mobile ? "scale-[0.72]" : ""}`} />
                </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* rotate arrows at his feet + angle */}
        {P && !still && (
          <div data-turn-hint className="pointer-events-none absolute z-10 -translate-x-1/2" style={{ left: P.cx, top: P.feet - P.h * 0.035 }}>
            <svg aria-hidden viewBox="-120 -20 240 40" className="pdp-in block" style={{ width: Math.max(170, fw * 1.7) }}>
              <path d="M-96 2A100 15 0 0 0 -20 15" fill="none" stroke="var(--color-cream)" strokeOpacity=".7" strokeWidth="1.3" />
              <path d="M-26 9l7 6-8 5" fill="none" stroke="var(--color-cream)" strokeOpacity=".8" strokeWidth="1.3" />
              <path d="M96 2A100 15 0 0 1 20 15" fill="none" stroke="var(--color-cream)" strokeOpacity=".7" strokeWidth="1.3" />
              <path d="M26 9l-7 6 8 5" fill="none" stroke="var(--color-cream)" strokeOpacity=".8" strokeWidth="1.3" />
            </svg>
            <p className="pdp-in mt-2 whitespace-nowrap text-center font-mono text-[10px] uppercase tracking-[0.24em] text-cream/70">
              Scroll to turn · <span data-deg className="text-cream">000°</span>
            </p>
          </div>
        )}

        {/* the flood: burgundy rises from the floor into the buy view */}
        <div data-flood aria-hidden className="absolute inset-0 z-20 bg-burgundy will-change-transform" style={{ transform: "translate3d(0,102%,0)" }}>
          <span className="absolute inset-x-0 -top-24 h-24 bg-gradient-to-b from-transparent to-burgundy" />
        </div>
        <Grain absolute opacity={0.07} />
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter id="dz-sharpen">
            <feConvolveMatrix order="3" kernelMatrix="0 -0.55 0 -0.55 3.2 -0.55 0 -0.55 0" preserveAlpha="true" />
          </filter>
        </svg>
      </div>
    </section>
  );
}
