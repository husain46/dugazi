/**
 * The DZ mark paths (D, then Z with its bar), traced from the client's mark (public/assets/logo/dz-logo.png).
 * Square ends, sharp corners, stroke DZ_STROKE. Shared with the preloader thread draw.
 */
export const DZ_PATHS = [
  "M24 78V24.6H38.4A4.6 4.6 0 0 1 43 29.2V68.2A7.2 7.2 0 0 1 35.8 75.4H32.2",
  "M54.4 24.6H75.4L57.4 75.4H77.3M55.1 49.2H76.7",
];
export const DZ_STROKE = 4.5;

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
        strokeWidth={DZ_STROKE}
        strokeLinejoin="miter"
      >
        {DZ_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}
