import { useId } from "react";

/**
 * Stainless-steel hook hanger (SVG). Brushed steel = banded gradient along the tube + a thin specular line on top
 * + a dark under-edge, so it reads as polished metal, not grey plastic. `.glint` (a light band masked to the steel)
 * sweeps across when the piece is hot (CSS in globals.css).
 * Coordinates: 200 wide; HOOKS[type] = the hook's contact point (where the wire / rail sits) + its path. The shirt
 * hanger is fitted inside each shirt, so it is drawn smaller: its hook is 1.5× so it reads the same size.
 *  - "shirt": hook + twisted neck + wire shoulders. The arms start at NECK = (100, 50), reach ARM = 88 to each side and
 *    fall at `slope` (dy/dx, measured per garment by scripts/fit.py), so they run just under that shirt's shoulders.
 *    It sits behind the garment: only the hook and the neck show above the collar.
 *  - "clip": hook + straight bar + two clips (in front of a trouser waistband at y ≈ 60)
 */
export const HOOKS = {
  shirt: { x: 109, y: 9, d: "M100 46V19a9 9 0 0 1 18 0q0 7.5-6.75 9" },
  clip: { x: 106, y: 15, d: "M100 46V22a6 6 0 0 1 12 0q0 5-4.5 6" },
};
export const NECK = { x: 100, y: 50 };
export const ARM = 88;

export default function Steel({ type, slope = 0.415, className = "" }: { type: "shirt" | "clip"; slope?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const drop = +(ARM * slope).toFixed(2);
  const h = type === "shirt" ? NECK.y + drop + 6 : 74;
  const tube = type === "shirt" ? 3 : 3.6;
  const paths =
    type === "shirt"
      ? [HOOKS.shirt.d, `M100 50 12 ${(NECK.y + drop).toFixed(2)}q-6 3 0 4.5h176q6-1.5 0-4.5Z`]
      : [HOOKS.clip.d, "M100 50v6", "M16 57.5h168"];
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
