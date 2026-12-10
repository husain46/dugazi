"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Grain from "@/components/Grain";
import SectionHeading from "@/components/ui/SectionHeading";
import { scrub } from "@/components/SmoothScroll";
import { dprCap, hasWebGL, mountGL } from "@/lib/gl";
import { lowEnd, reducedMotion } from "@/lib/motion";
import type { TeeState } from "./tee";
import { near } from "@/lib/near";

gsap.registerPlugin(ScrollTrigger);

/**
 * Scene 10: the Gandaberunda tee floats in a dark burgundy room, one warm spotlight, a glow on the floor. Three.js bends
 * the cut-out into cloth that bobs and ripples; scroll turns it so the bird print on the back faces you mid-section.
 * Not in products.ts: no price, no buy button. Reduced motion / low-end / no WebGL: the still photo, same light.
 */
export default function FloatingTee({ src }: { src: string }) {
  const root = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const callout = useRef<HTMLDivElement>(null);
  const [flat, setFlat] = useState(false);

  useEffect(() => near(root.current, () => {
    const el = root.current!;
    const toFlat = () => setFlat(true);
    if (reducedMotion() || lowEnd() || !hasWebGL()) return toFlat();

    // the callout tracks the print in 3D (set straight on the element: no React work per frame)
    const tag = callout.current!;
    const last = { t: "", o: "" };
    const state: TeeState = {
      p: 0,
      still: false,
      // only write what changed: an unchanged frame then costs the page nothing (will-change on both = no repaint)
      onPrint: (x, y, facing) => {
        const t = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        const o = String(Math.round(gsap.utils.clamp(0, 1, (facing - 0.9) * 12) * 100) / 100);
        if (t !== last.t) tag.style.transform = last.t = t;
        if (o !== last.o) tag.style.opacity = last.o = o;
      },
    };
    const gl = mountGL(
      host.current!,
      async () => {
        const { createTee } = await import("./tee");
        return createTee({ src, dpr: dprCap(2, 1.5), state });
      },
      { onFail: toFlat },
    );
    const st = ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom top",
      scrub: scrub(),
      onUpdate: (s) => (state.p = s.progress),
    });
    return () => {
      st.kill();
      gl.destroy();
    };
  }), [src]);

  return (
    <section ref={root} id="floating-tee" aria-labelledby="tee-title" className="cv-flow relative overflow-hidden bg-[#2a0610] text-cream">
      {/* the room: back wall, one warm spotlight from above, floor with a glow under the tee */}
      <div aria-hidden className="absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_var(--tee-x)_38%,#6b0b22_0%,#3d0713_45%,#1c0309_100%)] [--tee-x:50%] md:[--tee-x:64%]" />
        <div className="absolute inset-x-0 bottom-0 h-[30%] bg-[linear-gradient(180deg,#1a0308_0%,#2c050f_100%)]" />
        <div className="absolute inset-x-0 bottom-[30%] h-px bg-[linear-gradient(90deg,transparent,rgb(255_243_214/0.10),transparent)]" />
        <div className="absolute bottom-[16%] left-[var(--tee-x)] h-[18%] w-[min(70vw,720px)] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(255_170_120/0.28),rgb(190_40_60/0.12)_55%,transparent)] [--tee-x:50%] md:[--tee-x:64%]" />
        <div className="absolute left-[var(--tee-x)] top-0 h-[78%] w-[min(90vw,900px)] -translate-x-1/2 bg-[conic-gradient(from_180deg_at_50%_0%,transparent_158deg,rgb(255_214_170/0.09)_172deg,rgb(255_226_190/0.13)_180deg,rgb(255_214_170/0.09)_188deg,transparent_202deg)] [--tee-x:50%] [mask-image:linear-gradient(180deg,#000,transparent)] md:[--tee-x:64%]" />
      </div>

      <div className="relative grid min-h-[max(100svh,720px)] grid-rows-[auto_1fr] md:min-h-[max(110svh,760px)] md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:grid-rows-1">
        <div className="relative z-10 px-6 pt-28 md:self-center md:px-[6vw] md:pt-0 [&_h2]:text-[clamp(48px,5.4vw,104px)]">
          <SectionHeading eyebrow="Record 03 · Back print" sub="A bird that never forgets where it came from.">
            <span id="tee-title">
              The
              <br />
              Gandaberunda
            </span>
          </SectionHeading>
          <p className="mt-8 inline-flex items-center gap-3 rounded-full border border-cream/20 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.22em] text-cream/80">
            <span className="size-1.5 rounded-full bg-tan" />
            Record 03 · Coming soon
          </p>
        </div>
        <div className="relative max-md:min-h-[62svh] md:absolute md:inset-0">
          <div ref={host} aria-hidden className="absolute inset-0">
            {flat && (
              // eslint-disable-next-line @next/next/no-img-element -- plain still, sized by CSS like the 3D plane
              <img
                src={src}
                alt=""
                className="absolute left-1/2 top-[48%] h-[min(56svh,540px)] w-auto max-w-[78vw] -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_40px_40px_rgb(10_0_3/0.55)] md:left-[64%] md:max-w-[40vw]"
              />
            )}
          </div>
          {!flat && (
            <div ref={callout} aria-hidden className="pointer-events-none absolute left-0 top-0 opacity-0 [will-change:transform,opacity]">
              <span className="absolute left-0 top-0 size-2 -translate-1/2 rounded-full bg-cream shadow-[0_0_0_4px_rgb(255_243_214/0.18)]" />
              {/* up-right on desktop; mirrored up-left on phones so the label stays on screen */}
              <span className="absolute left-1 top-0 h-px w-[clamp(64px,9vw,150px)] origin-left -rotate-[24deg] bg-cream/70 max-md:-rotate-[156deg]" />
              <span className="absolute left-[clamp(60px,8.3vw,138px)] top-[clamp(-84px,-5.4vw,-54px)] whitespace-nowrap max-md:left-auto max-md:right-[58px] max-md:text-right font-mono text-[10px] uppercase tracking-[0.22em] text-cream/85">
                Gandaberunda
                <br />
                <span className="text-tan">Back-neck print</span>
              </span>
            </div>
          )}
        </div>
      </div>
      <p className="sr-only">The Gandaberunda tee, a grey cotton tee with the twin-headed bird printed at the back of the neck. Record 03, coming soon.</p>
      <Grain absolute opacity={0.07} />
    </section>
  );
}
