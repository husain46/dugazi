"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Grain from "@/components/Grain";
import SectionHeading from "@/components/ui/SectionHeading";
import { reducedMotion } from "@/lib/motion";

// the reel opens on a shoe close-up and ends on an Instagram card: loop the polo part only
const LOOP = [3.2, 9.5] as const;

/**
 * Scene 13: Seen on. Phone-frame cards in a row (scrolls sideways on phones, starting on the middle one). The creator
 * reel is the featured middle phone: it plays muted as soon as it scrolls into view and pauses off screen; a tap
 * pauses / plays it. The other two are real DUGAZI photos until more reels arrive.
 * Credit is a placeholder: get the creator's permission (and handle) before this goes live.
 */
export default function SeenOn({ reel, stills }: { reel: { src: string; poster: string } | null; stills: string[] }) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // phones: start on the middle (featured) phone
    const r = row.current!;
    if (r.scrollWidth > r.clientWidth) r.scrollLeft = (r.scrollWidth - r.clientWidth) / 2;
  }, []);

  return (
    <section id="seen-on" aria-labelledby="seen-title" className="cv-flow relative overflow-hidden bg-burgundy py-24 text-cream md:py-36">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_70%,#9a0a2c_0%,transparent_70%)] opacity-60" />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-10">
        <SectionHeading eyebrow="Out there" sub="Born on the court." align="center">
          <span id="seen-title">Seen on</span>
        </SectionHeading>
      </div>

      <div
        ref={row}
        data-lenis-prevent-touch
        className="relative mt-14 flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain px-[12vw] pb-6 pt-4 [scrollbar-width:none] md:mt-20 md:justify-center md:gap-[clamp(24px,3vw,56px)] md:overflow-visible md:px-10 [&::-webkit-scrollbar]:hidden"
      >
        {/* the reel is the featured middle phone, raised */}
        {reel && <ReelCard {...reel} />}
        {stills.map((src, i) => (
          <Phone key={src} className={`md:translate-y-12 ${i === 0 ? "-order-1" : ""}`}>
            <Image src={src} alt="DUGAZI, worn out" fill quality={90} sizes="(min-width: 768px) 300px, 76vw" className="object-cover" />
            <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgb(20_4_8/0.75))]" />
            <p className="absolute inset-x-0 bottom-6 text-center font-mono text-[10px] uppercase tracking-[0.26em] text-cream/85">More reels soon</p>
          </Phone>
        ))}
      </div>
      <p className="relative mt-6 text-center font-mono text-[10px] uppercase tracking-[0.24em] text-cream/45 md:hidden">Swipe</p>
      <Grain absolute opacity={0.07} />
    </section>
  );
}

function Phone({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`relative w-[min(76vw,300px)] shrink-0 snap-center md:w-[clamp(230px,19vw,300px)] ${className}`}>
      <div className="relative aspect-[9/19.5] rounded-[44px] bg-[linear-gradient(145deg,#2a2422,#0c0a09_40%,#1c1816)] p-[9px] shadow-[0_40px_80px_-30px_rgb(15_0_4/0.85),inset_0_0_0_1px_rgb(255_243_214/0.12)]">
        <div className="relative h-full overflow-hidden rounded-[36px] bg-nero">
          {children}
          <span aria-hidden className="absolute left-1/2 top-2.5 h-[22px] w-[30%] -translate-x-1/2 rounded-full bg-black" />
        </div>
      </div>
    </div>
  );
}

function ReelCard({ src, poster }: { src: string; poster: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const held = useRef(false); // paused by a tap: stays paused until it scrolls out and back in
  const [flash, setFlash] = useState<{ icon: "play" | "pause"; n: number } | null>(null);

  const play = () => {
    const v = video.current!;
    if (v.currentTime < LOOP[0] || v.currentTime > LOOP[1]) v.currentTime = LOOP[0];
    void v.play().catch(() => {});
  };

  useEffect(() => {
    const v = video.current!;
    const loop = () => v.currentTime > LOOP[1] && (v.currentTime = LOOP[0]);
    v.addEventListener("timeupdate", loop);
    // muted + inline: plays by itself once half of it is on screen, pauses when it leaves (not for reduced motion)
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) {
          held.current = false;
          v.pause();
        } else if (e.intersectionRatio >= 0.5 && !held.current && !reducedMotion()) play();
      },
      { threshold: [0, 0.5] },
    );
    io.observe(card.current!);
    return () => {
      v.removeEventListener("timeupdate", loop);
      io.disconnect();
    };
  }, []);

  const toggle = () => {
    const v = video.current!;
    const pausing = !v.paused;
    held.current = pausing;
    if (pausing) v.pause();
    else play();
    setFlash((f) => ({ icon: pausing ? "pause" : "play", n: (f?.n ?? 0) + 1 }));
  };

  return (
    <div ref={card} className="shrink-0 snap-center md:-translate-y-4">
      <Phone className="md:scale-[1.06]">
        <video
          ref={video}
          src={src}
          poster={poster}
          muted
          playsInline
          preload="metadata"
          aria-label="Creator reel: the Rugby Polo, worn out"
          className="absolute inset-0 size-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(20_4_8/0.35),transparent_22%,transparent_60%,rgb(20_4_8/0.8))]" />
        <button
          type="button"
          onClick={toggle}
          aria-label="Play or pause the reel"
          className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-8 focus-visible:outline-cream"
        />
        {/* tap feedback: the icon flashes in the middle and fades */}
        {flash && (
          <span
            key={flash.n}
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 z-20 grid size-16 -translate-x-1/2 -translate-y-1/2 animate-[dz-flash_700ms_ease-out_forwards] place-items-center rounded-full bg-black/45 text-cream"
          >
            <svg viewBox="0 0 24 24" className="size-6 fill-current">
              {flash.icon === "play" ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />}
            </svg>
          </span>
        )}
        <div className="pointer-events-none absolute inset-x-5 bottom-6 z-20">
          <p className="font-mono text-[11px] tracking-[0.08em] text-cream">@creator</p>
          <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.22em] text-cream/60">Rugby Polo</p>
        </div>
      </Phone>
    </div>
  );
}
