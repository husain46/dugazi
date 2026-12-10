"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { scrub } from "@/components/SmoothScroll";
import { dprCap, hasWebGL, mountGL } from "@/lib/gl";
import { lowEnd, reducedMotion } from "@/lib/motion";
import { near } from "@/lib/near";
import SlashLabel from "@/components/ui/SlashLabel";

gsap.registerPlugin(ScrollTrigger);

/**
 * Scene 7: polyester melt. Sticky, short. A dark glossy synthetic sheet (POLYESTER, one cold specular streak) burns
 * away in a noise dissolve with an ember edge, revealing matte cotton jersey with COTTON printed in burgundy. Both textures are procedural (GLSL).
 * Reduced motion: the final cotton still. No WebGL: a CSS cotton panel with the word.
 */
export default function PolyesterMelt() {
  const root = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [flat, setFlat] = useState(false);

  useEffect(() => near(root.current, () => {
    const el = root.current!;
    const q = gsap.utils.selector(el);
    const still = reducedMotion();
    const ctx = gsap.context(() => {}, el);
    let tl: gsap.core.Timeline | undefined;
    const toFlat = () => {
      ctx.revert();
      setFlat(true);
      el.style.height = "100svh";
      gsap.set(q("[data-line]"), { autoAlpha: 1 });
      gsap.set(q("[data-hint], [data-intro]"), { autoAlpha: 0 });
    };
    if (!hasWebGL()) return toFlat();
    const state = { p: still ? 1 : 0, still };
    // full-screen shader: keep the pixel count sane (it's soft texture; the words are drawn at full res)
    const dpr = lowEnd() ? 0.75 : dprCap(1.5, 1);
    const gl = mountGL(
      host.current!,
      async () => {
        const { createMelt } = await import("./melt");
        return createMelt({ dpr, state });
      },
      { animate: !still, onFail: toFlat, onFreeze: () => void (tl?.scrollTrigger && tl.progress(tl.scrollTrigger.progress)) },
    );
    if (still) {
      el.style.height = "100svh";
      gsap.set(q("[data-line]"), { autoAlpha: 1 });
      gsap.set(q("[data-hint], [data-intro]"), { autoAlpha: 0 });
      return () => gl.destroy();
    }

    ctx.add(() => {
      tl = gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: scrub() },
        })
        .to(state, { p: 1, duration: 0.8, ease: "power1.inOut" }, 0.05)
        .to(q("[data-hint]"), { autoAlpha: 0, duration: 0.08 }, 0.04)
        .to(q("[data-intro]"), { autoAlpha: 0, y: -16, duration: 0.14 }, 0.3)
        .fromTo(q("[data-line]"), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: "power2.out" }, 0.66)
        .set({}, {}, 1);
    });
    return () => {
      ctx.revert();
      gl.destroy();
    };
  }), []);

  return (
    <section ref={root} id="polyester-melt" aria-labelledby="melt-title" className="cv relative h-[220svh] bg-nero md:h-[260svh]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div ref={host} aria-hidden className="absolute inset-0">
          {flat && (
            <div className="absolute inset-0 grid place-items-center bg-cream-2 bg-[repeating-linear-gradient(90deg,rgb(0_0_0/0.025)_0_2px,transparent_2px_7px)] pb-[12svh]">
              <span className="font-display text-[clamp(90px,22vw,340px)] leading-none text-burgundy">COTTON</span>
            </div>
          )}
        </div>
        <h2 id="melt-title" className="sr-only">
          Polyester melts away. Cotton stays.
        </h2>
        {/* over the plastic, before it burns (the big POLYESTER is in the shader) */}
        <div data-intro className="absolute inset-x-0 top-[88px] z-10 mx-auto flex max-w-[1400px] flex-col items-start gap-4 px-5 md:top-[104px] md:px-10">
          <SlashLabel parts={["Record 03", "No polyester"]} className="text-cream-2" />
          <p className="max-w-[16ch] font-serif text-[clamp(24px,2.8vw,40px)] italic leading-[1.05] text-cream-2">It shines. It sweats. It never softens.</p>
        </div>
        <p data-hint className="absolute inset-x-0 bottom-7 text-center font-mono text-[10px] uppercase tracking-[0.3em] text-cream-2/70">
          Scroll — burn it
        </p>
        <p
          data-line
          className="invisible absolute inset-x-5 bottom-[15svh] text-center font-serif text-[clamp(26px,3.4vw,52px)] italic leading-[1.05] text-wine md:bottom-[13svh]"
        >
          India&apos;s answer to a polyester world.
        </p>
      </div>
    </section>
  );
}
