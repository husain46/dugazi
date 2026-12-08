/** The DZ mark paths (D, then Z with its bar). Shared with the preloader thread draw. */
export const DZ_PATHS = [
  "M24 28v42M24 28h12a10 10 0 0 1 10 10v22a12 12 0 0 1-12 12",
  "M56 28h20L58 72h20M57 50h19",
];

/**
 * The DZ mark — rounded line D + Z with a bar. Paths are the client's mark; do not redraw.
 * `badge`: navy disc with cream strokes. `line`: strokes only, in currentColor
 * (cream on burgundy, navy on cream).
 */
export default function Logo({
  variant = "line",
  className = "size-10",
  title = "DUGAZI",
}: {
  variant?: "line" | "badge";
  className?: string;
  title?: string;
}) {
  const badge = variant === "badge";
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={title}>
      {badge && <circle cx="50" cy="50" r="48" fill="#031f3d" />}
      <g
        fill="none"
        stroke={badge ? "#fff3d6" : "currentColor"}
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {DZ_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}
