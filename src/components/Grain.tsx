const noise =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/**
 * Film grain overlay. Fixed by default; pass `absolute` to scope it to a section.
 * Static (rasterised once, its own compositor layer); hidden on low-end devices (html.lite).
 */
export default function Grain({ opacity = 0.07, absolute = false }: { opacity?: number; absolute?: boolean }) {
  return (
    <div
      aria-hidden
      className={`grain ${absolute ? "absolute" : "fixed"} inset-0 pointer-events-none z-[60] mix-blend-overlay [contain:strict] [transform:translateZ(0)]`}
      style={{ backgroundImage: noise, opacity }}
    />
  );
}
