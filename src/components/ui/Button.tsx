"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useMagnetic } from "@/lib/useMagnetic";

type Props = {
  children: ReactNode;
  /** primary = burgundy fill; ghost = cream outline (on dark) or burgundy outline (tone="light"). */
  variant?: "primary" | "ghost";
  tone?: "dark" | "light";
  href?: string;
  onClick?: () => void;
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
};

const styles = {
  primary: {
    dark: "bg-burgundy text-cream ring-1 ring-cream/25 [--fill:var(--color-cream)] [--on-fill:var(--color-burgundy)]",
    light: "bg-burgundy text-cream [--fill:var(--color-wine)] [--on-fill:var(--color-cream)]",
  },
  ghost: {
    dark: "text-cream ring-1 ring-cream/60 [--fill:var(--color-cream)] [--on-fill:var(--color-burgundy)]",
    light: "text-burgundy ring-1 ring-burgundy/60 [--fill:var(--color-burgundy)] [--on-fill:var(--color-cream)]",
  },
};

/** Pill CTA with a magnetic hover and a fill that rises from below. */
export default function Button({
  children,
  variant = "primary",
  tone = "dark",
  href,
  onClick,
  className = "",
  type = "button",
  disabled,
}: Props) {
  const { ref, inner } = useMagnetic<HTMLAnchorElement & HTMLButtonElement, HTMLSpanElement>();

  const cls = `group relative inline-flex h-13 items-center justify-center overflow-hidden rounded-full px-8 font-sans text-[13px] font-semibold uppercase tracking-[0.16em] [transition:color_500ms,opacity_500ms,scale_160ms_var(--ease-out)] hover:text-(--on-fill) active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current disabled:pointer-events-none disabled:opacity-40 ${styles[variant][tone]} ${className}`;

  const body = (
    <>
      <span
        aria-hidden
        className="absolute inset-0 translate-y-[101%] rounded-[50%_50%_0_0/40%_40%_0_0] bg-(--fill) transition-[translate,border-radius] duration-500 ease-in-out group-hover:translate-y-0 group-hover:rounded-none"
      />
      <span ref={inner} className="relative inline-flex items-center gap-3">
        {children}
      </span>
    </>
  );

  if (href)
    return (
      <Link ref={ref} href={href} className={cls}>
        {body}
      </Link>
    );
  return (
    <button ref={ref} type={type} onClick={onClick} disabled={disabled} className={cls}>
      {body}
    </button>
  );
}
