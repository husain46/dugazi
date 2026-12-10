"use client";

import { useEffect, useRef } from "react";
import { reducedMotion } from "@/lib/motion";
import { createTurn, type TurnData } from "./turn";

export type { TurnData } from "./turn";

/**
 * /lab preview of the 360° turn (the product page drives turn.ts from scroll). Drag to turn; spins slowly until
 * dragged (not with reduced motion). Pass `angle` (degrees) to drive it from outside.
 */
export default function Turntable({ data, angle, className = "" }: { data: TurnData; angle?: number; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const ext = useRef(angle);
  useEffect(() => {
    ext.current = angle;
  }, [angle]);

  useEffect(() => {
    const el = host.current!;
    const turn = createTurn(el, data, () => ({ cx: el.clientWidth / 2, feet: el.clientHeight * 0.93, h: el.clientHeight * 0.8 }), { mobile: window.innerWidth < 768 });
    const still = reducedMotion();
    let theta = 0;
    let vel = 0;
    let drag: { x: number; t: number } | null = null;
    let touched = false;
    let speed = 0;
    let raf = 0;
    let last = performance.now();
    const ro = new ResizeObserver(() => turn.resize());
    ro.observe(el);
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
      last = now;
      const box = el.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      const prev = theta;
      if (ext.current !== undefined) theta = ext.current;
      else if (!drag) {
        if (Math.abs(vel) > 1) theta += vel * dt;
        else if (!touched && !still) theta += 22 * dt;
        vel *= Math.pow(0.04, dt);
      }
      speed = dt > 0 ? speed * 0.8 + (0.2 * (theta - prev)) / dt : speed;
      turn.draw(theta, speed);
    };
    raf = requestAnimationFrame(tick);
    const down = (e: PointerEvent) => {
      if (ext.current !== undefined) return;
      drag = { x: e.clientX, t: performance.now() };
      touched = true;
      vel = 0;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const now = performance.now();
      const d = (e.clientX - drag.x) * 0.45;
      theta -= d;
      vel = -d / Math.max(0.008, (now - drag.t) / 1000);
      drag = { x: e.clientX, t: now };
    };
    const up = () => (drag = null);
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      turn.destroy();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
  }, [data]);

  return <div ref={host} data-cursor="Drag" aria-label="360° view — drag to turn" role="img" className={`relative touch-pan-y ${className}`} />;
}
