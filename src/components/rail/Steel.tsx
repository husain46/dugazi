import { useId } from "react";

/**
 * Stainless-steel hook hanger (SVG). Brushed steel = banded gradient along the tube + a thin specular line on top
 * + a dark under-edge, so it reads as polished metal, not grey plastic. `.glint` (a light band masked to the steel)
 * sweeps across when the piece is hot (CSS in globals.css).
 * Coordinates: 200 wide; the hook's contact point (where the wire / rail sits) is HOOK = (106, 15).
 *  - "shirt": hook + twisted neck + wire shoulders (sits behind the garment; only the hook shows above the collar)
 *  - "clip": hook + straight bar + two clips (in front of a trouser waistband at y ≈ 60)
 */
export const HOOK = { x: 106, y: 15 };
export const STEEL_H = { shirt: 92, clip: 74 };

const PATHS = {
  shirt: ["M100 46V22a6 6 0 0 1 12 0q0 5-4.5 6", "M100 50 12 86.5q-6 3 0 4.5h176q6-1.5 0-4.5Z"],
  clip: ["M100 46V22a6 6 0 0 1 12 0q0 5-4.5 6", "M100 50v6", "M16 57.5h168"],
};

export default function Steel({ type, className = "" }: { type: "shirt" | "clip"; className?: string }) {
  const id = useId().replace(/:/g, "");
  const h = STEEL_H[type];
  const tube = type === "shirt" ? 3 : 3.6;
  const paths = PATHS[type];
  return (
    <svg viewBox={`0 0 200 ${h}`} aria-hidden className={`steel overflow-visible ${className}`}>
      <defs>
        {/* brushed bands along the tube */}
        <linearGradient id={`s${id}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="200" y2="60">
          <stop offset="0" stopColor="#5d6168" />
          <stop offset=".18" stopColor="#d9dee4" />
          <stop offset=".3" stopColor="#7d838b" />
          <stop offset=".46" stopColor="#f4f6f8" />
          <stop offset=".58" stopColor="#8c929a" />
          <stop offset=".74" stopColor="#e3e7ec" />
          <stop offset=".88" stopColor="#6c7178" />
          <stop offset="1" stopColor="#c9ced5" />
        </linearGradient>
        <linearGradient id={`g${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset=".5" stopColor="#fff" stopOpacity=".95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`m${id}`} maskUnits="userSpaceOnUse" x="-10" y="-10" width="220" height={h + 20}>
          {paths.map((d) => (
            <path key={d} d={d} fill="none" stroke="#fff" strokeWidth={tube + 0.6} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {type === "clip" && <path d="M39 52h12v17H39ZM149 52h12v17h-12Z" fill="#fff" />}
        </mask>
      </defs>
      {/* contact shadow under the tube */}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" transform="translate(0.6 1.4)" stroke="rgb(0 0 0 / 0.55)" strokeWidth={tube}>
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {paths.map((d) => (
          <path key={d} d={d} stroke={`url(#s${id})`} strokeWidth={tube} />
        ))}
        {/* specular line riding on top of the tube */}
        {paths.map((d) => (
          <path key={`h${d}`} d={d} stroke="rgb(255 255 255 / 0.75)" strokeWidth={0.7} transform="translate(-0.5 -0.8)" />
        ))}
      </g>
      {type === "shirt" && <rect x="97.6" y="44" width="4.8" height="7" rx="1.4" fill={`url(#s${id})`} />}
      {type === "clip" &&
        [39, 149].map((x) => (
          <g key={x}>
            <rect x={x} y="52" width="12" height="17" rx="1.6" fill={`url(#s${id})`} stroke="rgb(0 0 0 / 0.35)" strokeWidth=".6" />
            <path d={`M${x + 2} 55.5h8M${x + 2} 66h8`} stroke="rgb(255 255 255 / 0.55)" strokeWidth=".7" />
          </g>
        ))}
      <g mask={`url(#m${id})`}>
        <rect className="glint" x="-70" y="-10" width="60" height={h + 20} fill={`url(#g${id})`} />
      </g>
    </svg>
  );
}
