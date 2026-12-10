import type { CSSProperties, ReactNode } from "react";
import Steel, { ARM, HOOKS, NECK } from "@/components/rail/Steel";
import type { Hang } from "@/lib/rail";

const TEE: Hang = { nx: 0.5, jy: 0.075, hs: 0.27, slope: 0.3, sr: [0.79, 0.12] };

/**
 * A garment on the same stainless-steel hanger as the rail, hook contact at this element's origin (a size-0 box:
 * put it where the hook should hang; rotate it to swing the whole unit from the hook). Tops sit on a shirt hanger
 * fitted to their shoulders (scripts/fit.py → `hang`); bottoms are gripped by a clip hanger. `height` = garment
 * height (any CSS length). `children` replaces the photo (placeholder garment), drawn in the same box.
 */
export default function Hanger({
  src,
  aspect,
  kind,
  hang,
  height,
  className = "",
  style,
  children,
}: {
  src?: string;
  aspect: number;
  kind: "top" | "bottom";
  hang?: Hang | null;
  height: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const type = kind === "top" ? "shirt" : "clip";
  const fit = kind === "top" ? (hang ?? TEE) : null;
  const H = HOOKS[type];
  const hw = fit ? (fit.hs * 200) / ARM : 1.08;
  const u = (n: number) => `calc(var(--gh) * ${aspect.toFixed(4)} * ${hw.toFixed(4)} * ${(n / 200).toFixed(4)})`;
  const at = fit
    ? { left: `calc(${u(NECK.x - H.x)} - var(--gw) * ${fit.nx})`, top: `calc(${u(NECK.y - H.y)} - var(--gh) * ${fit.jy})` }
    : { left: `calc(${u(100 - H.x)} - var(--gw) / 2)`, top: u(41) };
  return (
    <div
      className={`absolute size-0 ${className}`}
      style={{ "--gh": height, "--gw": `calc(var(--gh) * ${aspect.toFixed(4)})`, ...style } as CSSProperties}
    >
      <span
        aria-hidden
        className={`pointer-events-none absolute ${type === "shirt" ? "z-0" : "z-20"}`}
        style={{ left: `calc(-1 * ${u(H.x)})`, top: `calc(-1 * ${u(H.y)})`, width: u(200) }}
      >
        <Steel type={type} slope={fit?.slope} className="block h-auto w-full" />
      </span>
      <div className="absolute z-10" style={{ ...at, width: "var(--gw)", height: "var(--gh)" }}>
        {children ?? (
          // eslint-disable-next-line @next/next/no-img-element -- a cut-out sized by CSS vars; next/image adds nothing here
          <img src={src} alt="" draggable={false} className="size-full select-none object-contain drop-shadow-[0_24px_30px_rgb(0_0_0/0.5)]" />
        )}
      </div>
    </div>
  );
}

/** Placeholder garment (no studio photo yet): a flat cotton silhouette in the real colour, knit texture on top. */
export function Silhouette({ kind, fill }: { kind: "top" | "bottom"; fill: string }) {
  const d =
    kind === "top"
      ? "M78 6q22 14 44 0l40 14 34 40-26 22-20-16v130H50V66L30 82 4 60l34-40Z"
      : "M52 4h96l10 210h-50l-8-150-8 150H42Z";
  return (
    <span className="relative block size-full">
      <span
        className="absolute inset-0"
        style={{
          background: fill,
          maskImage: `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 220' preserveAspectRatio='none'><path d='${d}'/></svg>`)}")`,
          maskSize: "100% 100%",
        }}
      />
      <svg viewBox="0 0 200 220" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <defs>
          <pattern id={`knit-${kind}`} width="6" height="5" patternUnits="userSpaceOnUse">
            <path d="M0 0l3 5 3-5" fill="none" stroke="rgb(0 0 0 / 0.16)" strokeWidth="0.8" />
          </pattern>
          <linearGradient id={`shade-${kind}`} x1="0" x2="1">
            <stop offset="0" stopColor="#000" stopOpacity=".28" />
            <stop offset=".45" stopColor="#fff" stopOpacity=".08" />
            <stop offset="1" stopColor="#000" stopOpacity=".32" />
          </linearGradient>
        </defs>
        <path d={d} fill={`url(#knit-${kind})`} />
        <path d={d} fill={`url(#shade-${kind})`} />
        <path d={d} fill="none" stroke="rgb(255 243 214 / 0.25)" strokeWidth="1" />
      </svg>
    </span>
  );
}
