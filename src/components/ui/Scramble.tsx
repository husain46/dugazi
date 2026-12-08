"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/motion";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*+";

/**
 * Text that resolves left→right out of random glyphs: once when it enters view,
 * and again on hover. Static for reduced motion.
 */
export default function Scramble({
  text,
  className = "",
  duration = 900,
  replayOnHover = true,
}: {
  text: string;
  className?: string;
  duration?: number;
  replayOnHover?: boolean;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return;
    let raf = 0;

    const run = () => {
      cancelAnimationFrame(raf);
      const start = performance.now();
      const frame = (now: number) => {
        const t = Math.min((now - start) / duration, 1);
        const done = Math.floor(t * text.length);
        let out = text.slice(0, done);
        for (let i = done; i < text.length; i++)
          out += text[i] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        el.textContent = out;
        if (t < 1) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        run();
        io.disconnect();
      }
    });
    io.observe(el);
    if (replayOnHover) el.addEventListener("pointerenter", run);

    return () => {
      io.disconnect();
      el.removeEventListener("pointerenter", run);
      cancelAnimationFrame(raf);
      el.textContent = text;
    };
  }, [text, duration, replayOnHover]);

  return (
    <span ref={ref} aria-label={text} className={className}>
      {text}
    </span>
  );
}
