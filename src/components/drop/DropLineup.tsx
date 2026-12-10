"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import Grain from "@/components/Grain";
import Button from "@/components/ui/Button";
import { looks } from "@/data/products";
import { useLive } from "@/lib/useLive";
import Lineup, { piecesFor, type LookPhotos } from "@/components/home/walkup/Lineup";
import { LINEUP, type Rect } from "@/components/home/walkup/scene";

const EDGES = [0, ...LINEUP.gaps, 1];

/**
 * /drop: the real RECORD 03 lineup photo with the walk-up's hover cards (desktop) / tap sheet (touch). The hovered
 * model gets a soft light, the other columns dim. Phones show the photo a little wider than the screen (edges are
 * only studio) so the five stay as large as possible.
 */
export default function DropLineup({ photos, home = false }: { photos: LookPhotos; home?: boolean }) {
  const root = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [lr, setLr] = useState<{ rect: Rect; touch: boolean } | null>(null);
  const rect = lr?.rect ?? null;
  const touch = !!lr?.touch;
  const [active, setActive] = useState(-1);
  useLive(root);

  const pieces = piecesFor(photos);

  useLayoutEffect(() => {
    const el = box.current!;
    const fit = () => {
      const W = el.clientWidth;
      const w = W < 768 ? W * 1.3 : Math.min(W, 1600);
      setLr({ rect: { x: (W - w) / 2, y: 0, w, h: w / LINEUP.aspect }, touch: !window.matchMedia("(hover: hover) and (pointer: fine)").matches });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <section
      ref={root}
      id={home ? "lineup-row" : "lineup"}
      aria-labelledby="lineup-title"
      className={`relative overflow-hidden bg-nero pt-24 text-cream md:pt-32 ${home ? "desk:hidden" : ""}`}
    >
      {home ? (
        <div className="relative z-10 px-5 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-cream-2/80">DUGAZI — Five looks</p>
          <h2 id="lineup-title" className="mt-2.5 whitespace-nowrap font-display text-[clamp(24px,7.2vw,64px)] uppercase leading-[0.95] tracking-[0.02em]">
            Record 03 <span className="text-tan">·</span> Available now
          </h2>
          <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.28em] text-tan">Tap a look</p>
        </div>
      ) : (
        <div className="relative z-10 mx-auto flex max-w-[1400px] flex-col gap-4 px-5 md:flex-row md:items-end md:justify-between md:px-10">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-cream/60">Record 03 · Five looks</p>
            <h2 id="lineup-title" className="mt-3 font-display text-[clamp(56px,9vw,150px)] uppercase leading-[0.86]">
              The lineup
            </h2>
          </div>
          <p className="font-serif text-[clamp(20px,2vw,28px)] italic text-cream/85 md:pb-3">{touch ? "Tap a look to shop it." : "Hover a look to shop it."}</p>
        </div>
      )}

      <div ref={box} className="relative mt-4 w-full" style={{ height: rect ? rect.h : "56.25vw" }}>
        {rect && (
          <>
            <div className="absolute [mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)]" style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>
              <Image src="/assets/walkup/lineup.jpg" alt="RECORD 03: five models in a line in DUGAZI cotton" fill quality={90} sizes="(max-width: 768px) 130vw, 1600px" className="object-cover" />
              {/* per-model dim + light, exact to the columns between them */}
              {looks.map((l, i) => (
                <div key={l.model} aria-hidden className="absolute inset-y-0" style={{ left: `${EDGES[i] * 100}%`, width: `${(EDGES[i + 1] - EDGES[i]) * 100}%` }}>
                  <span className="absolute inset-0 bg-nero/70 transition-opacity duration-500" style={{ opacity: active >= 0 && active !== i ? 1 : 0 }} />
                  <span
                    className="absolute inset-0 bg-[radial-gradient(60%_45%_at_50%_0%,rgb(255_243_214/0.28),transparent_80%),radial-gradient(50%_10%_at_50%_92%,rgb(255_243_214/0.22),transparent_80%)] mix-blend-screen transition-opacity duration-500"
                    style={{ opacity: active === i ? 1 : 0 }}
                  />
                </div>
              ))}
            </div>
            <Lineup rect={rect} touch={touch} pieces={pieces} onFocus={setActive} />
          </>
        )}
      </div>
      {home && (
        <div className="relative z-10 flex flex-col items-center gap-4 pb-6 pt-2">
          <p className="font-serif text-[clamp(20px,5vw,28px)] italic text-cream-2">Only cotton allowed.</p>
          <Button href="/drop">Shop the lineup</Button>
        </div>
      )}
      <Grain absolute opacity={0.06} />
    </section>
  );
}
