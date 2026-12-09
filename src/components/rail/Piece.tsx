import Link from "next/link";
import type { CSSProperties, PointerEvent } from "react";
import Logo from "@/components/ui/Logo";
import PriceTag from "@/components/ui/PriceTag";
import { formatPrice } from "@/data/products";
import type { RailItem } from "@/lib/rail";
import Steel, { HOOK } from "./Steel";

export const STRIPS = 10;
const u = (n: number) => `calc(var(--hw) * ${(n / 200).toFixed(4)})`; // steel units → px

/**
 * One piece hanging on a STAINLESS-STEEL hook. Lives in a rail that sets --top-h / --bottom-h (garment heights),
 * --hook-y (hook contact, from the rail top) and --floor-y. `wire`: a thin steel wire up to the ceiling + a spot
 * can, a warm cone of light and a pool on the floor (gallery). Without it, the hook sits on a rail tube (shop).
 * The garment is drawn as STRIPS slices of one background image so it can ripple (CSS, transform only) when hot.
 * Data hooks for the rail: [data-piece], [data-swing], [data-tag], [data-strip], [data-piece-link].
 */
export default function Piece({
  item,
  wire = false,
  onHot,
  style,
  className = "",
}: {
  item: RailItem;
  wire?: boolean;
  onHot?: (el: HTMLElement, on: boolean, dir: number) => void;
  style?: CSSProperties;
  className?: string;
}) {
  const card = !item.img;
  const type = item.kind === "bottom" || card ? "clip" : "shirt";
  const aspect = card ? 0.8 : item.w / item.h;
  const gh = item.kind === "bottom" && !card ? "var(--bottom-h)" : "var(--top-h)";
  const vars = {
    "--gh": gh,
    "--gw": `calc(${gh} * ${aspect.toFixed(4)})`,
    "--hw": `calc(${gh} * ${aspect.toFixed(4)} * ${type === "shirt" ? 0.8 : 1.08})`,
    ...style,
  } as CSSProperties;
  // garment hangs from the neck (shirt) or is gripped by the clips (bar at 57.5)
  const top = type === "shirt" ? 35 : 41;
  const hot = (on: boolean) => (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse") onHot?.(e.currentTarget.closest<HTMLElement>("[data-piece]")!, on, Math.sign(e.movementX) || 1);
  };
  // out-of-sync rest sway, stable per piece (no random during render)
  const seed = [...item.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const sd = 3.4 + (seed % 97) / 60;
  const label = `${item.name}, ${item.colour}, ${formatPrice(item.price)}, ${item.gsm} GSM`;
  // tag hangs off the right sleeve / the right clip
  const tagAt =
    type === "shirt"
      ? {
          x: "calc(var(--gw) * 0.36)",
          y: "calc(var(--hw) * 0.175 + var(--gh) * 0.13)",
        }
      : { x: u(155 - HOOK.x), y: u(69 - HOOK.y) };

  return (
    <div data-piece data-img={item.img ?? undefined} className={`rail-piece relative shrink-0 ${className}`} style={vars}>
      {/* bare wrapper: the dim (opacity transition) then restyles one div a frame, not every layer of the piece */}
      <div>
        {wire && (
          <>
            <span aria-hidden className="rail-cone" />
            <span aria-hidden className="rail-fixture" />
            <span aria-hidden className="rail-wire" />
          </>
        )}
        <span aria-hidden className="rail-pool" />

        <div data-swing className="absolute left-1/2 top-[var(--hook-y)] size-0 will-change-transform">
          <div
            className="rail-swing absolute left-0 top-0 size-0"
            style={{
              animationDuration: `${sd.toFixed(2)}s`,
              animationDelay: `${((-((seed >> 7) % 100) / 100) * sd).toFixed(2)}s`,
            }}
          >
            {/* plain wrapper: an animated element restyles its direct children every frame; keep that to one bare div */}
            <div>
              <span
                className={`pointer-events-none absolute ${type === "shirt" ? "z-0" : "z-20"}`}
                style={{
                  left: `calc(-1 * ${u(HOOK.x)})`,
                  top: `calc(-1 * ${u(HOOK.y)})`,
                  width: "var(--hw)",
                }}
              >
                <Steel type={type} className="block h-auto w-full" />
              </span>
              <Link
                href={`/product/${item.slug}`}
                data-piece-link
                data-cursor="View"
                aria-label={label}
                onPointerEnter={hot(true)}
                onPointerLeave={hot(false)}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && onHot?.(e.currentTarget.closest<HTMLElement>("[data-piece]")!, true, 1)}
                onBlur={(e) => onHot?.(e.currentTarget.closest<HTMLElement>("[data-piece]")!, false, 1)}
                className="rail-garment absolute z-10 block outline-none"
                style={{
                  left: `calc(${u(100 - HOOK.x)} - var(--gw) / 2)`,
                  top: u(top),
                  width: "var(--gw)",
                  height: "var(--gh)",
                }}
                draggable={false}
              >
                {card ? (
                  <span className="rail-card glass absolute inset-0 flex flex-col items-center justify-between overflow-hidden bg-burgundy/45! px-2 pb-4 pt-6 text-center text-cream md:px-3 md:pt-7">
                    <Logo className="size-9 opacity-80" />
                    <span>
                      <span className="block font-mono text-[8px] uppercase tracking-[0.2em] text-cream/55 md:text-[9px] md:tracking-[0.24em]">Coming to the rail</span>
                      <span className="mt-2 block font-display text-[clamp(15px,1.6vw,24px)] uppercase leading-[0.95]">{item.name}</span>
                    </span>
                    <span className="whitespace-nowrap font-mono text-[10px] md:text-[11px]">
                      {formatPrice(item.price)} · {item.gsm} GSM
                    </span>
                  </span>
                ) : (
                  <>
                    <span aria-hidden className="rail-shadow" />
                    {Array.from({ length: STRIPS }, (_, i) => (
                      <span
                        key={i}
                        data-strip
                        aria-hidden
                        className="rail-strip"
                        style={{
                          top: `calc(var(--gh) * ${i / STRIPS})`,
                          backgroundPosition: `0 calc(var(--gh) * ${-i / STRIPS})`,
                          animationDelay: `${(i * 0.07).toFixed(2)}s`,
                        }}
                      />
                    ))}
                  </>
                )}
              </Link>

              {/* cream price tag on a string */}
              <div data-tag aria-hidden className="pointer-events-none absolute z-30 size-0 will-change-transform" style={{ left: tagAt.x, top: tagAt.y }}>
                <div>
                  <div className="rail-tag absolute left-0 top-0 flex -translate-x-1/2 flex-col items-center">
                    <span className="h-[calc(var(--gh)*0.16)] w-px bg-tan/90" />
                    <PriceTag price={item.price} name={item.name} meta={`${item.gsm} GSM · cotton`} className="-mt-[9px] origin-top scale-[0.78]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
