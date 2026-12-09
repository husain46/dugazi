"use client";

import { useEffect, useRef, useState } from "react";
import { dprCap, mountGL } from "@/lib/gl";
import { lowEnd, reducedMotion } from "@/lib/motion";
import type { SwatchState } from "./swatch";

/** The 3D cotton swatch for the GSM slider. `k`: 0 = 180 GSM … 1 = 280 GSM. No WebGL (renderer fails): a CSS swatch. */
export default function GsmSwatch({ k }: { k: number }) {
  const host = useRef<HTMLDivElement>(null);
  const state = useRef<SwatchState>({ k, still: false });
  const draw = useRef<() => void>(() => {});
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    const s = state.current;
    s.still = reducedMotion();
    const gl = mountGL(
      host.current!,
      async () => {
        const { createSwatch } = await import("./swatch");
        return createSwatch({ dpr: lowEnd() ? 1 : dprCap(), state: s });
      },
      { animate: !s.still, margin: "40% 0px", onFail: () => setFlat(true) },
    );
    draw.current = gl.draw;
    return () => gl.destroy();
  }, []);

  useEffect(() => {
    state.current.k = k;
    if (state.current.still) draw.current();
  }, [k]);

  return (
    <div className="relative aspect-[4/3] w-full">
      {/* soft floor shadow, heavier fabric sits a little lower and darker */}
      <div
        aria-hidden
        className="absolute inset-x-[16%] bottom-[12%] h-[16%] rounded-[50%] bg-wine/30 blur-2xl transition-transform duration-700"
        style={{ transform: `scale(${1 + k * 0.12}, ${1 + k * 0.5})` }}
      />
      <div ref={host} aria-hidden className="absolute inset-0">
        {flat && (
          <div
            className="absolute inset-[18%_14%] -skew-x-6 rounded-[10px] bg-burgundy bg-[repeating-linear-gradient(90deg,rgb(0_0_0/0.18)_0_2px,transparent_2px_6px)]"
            style={{ boxShadow: `0 ${4 + k * 14}px 0 #4b0a14, 0 30px 40px -20px rgb(75 10 20 / 0.5)` }}
          />
        )}
      </div>
    </div>
  );
}
