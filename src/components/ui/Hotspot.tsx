import type { MouseEvent } from "react";

/** Pulsing hotspot dot. Use inside a `relative` box; x/y are percentages. */
export default function Hotspot({
  x,
  y,
  label,
  active = false,
  onClick,
  onHover,
}: {
  x?: number;
  y?: number;
  label: string;
  active?: boolean;
  onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
  onHover?: (on: boolean) => void;
}) {
  const placed = x !== undefined && y !== undefined;
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      onPointerEnter={(e) => e.pointerType === "mouse" && onHover?.(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && onHover?.(false)}
      className={`tap group grid size-9 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-cream ${placed ? "absolute -translate-x-1/2 -translate-y-1/2" : "relative"}`}
      style={placed ? { left: `${x}%`, top: `${y}%` } : undefined}
    >
      <span aria-hidden className="hotspot-pulse absolute inset-1.5 rounded-full border border-cream" />
      <span
        aria-hidden
        className={`relative size-3 rounded-full shadow-[0_0_0_4px_rgb(255_243_214/0.18)] transition-[scale,background-color] duration-300 group-hover:scale-125 ${active ? "scale-125 bg-burgundy ring-2 ring-cream" : "bg-cream"}`}
      />
    </button>
  );
}
