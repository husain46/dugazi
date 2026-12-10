"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Grain from "@/components/Grain";
import SectionHeading from "@/components/ui/SectionHeading";
import { finePointer } from "@/lib/motion";

// the reel opens on a shoe close-up and ends on an Instagram card: loop the polo part only
const LOOP = [3.2, 9.5] as const;

/**
 * Scene 13: Seen on. Phone-frame cards in a row (scrolls sideways on phones). The creator reel plays muted on hover
 * (desktop) or tap (touch), and pauses off screen. The other two are real DUGAZI photos until more reels arrive.
 * Credit is a placeholder: get the creator's permission (and handle) before this goes live.
 */
export default function SeenOn({ reel, stills }: { reel: { src: string; poster: string } | null; stills: string[] }) {
  return (
    <section id="seen-on" aria-labelledby="seen-title" className="relative overflow-hidden bg-burgundy py-24 text-cream md:py-36">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_70%,#9a0a2c_0%,transparent_70%)] opacity-60" />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-10">
        <SectionHeading eyebrow="Out there" sub="Born on the court." align="center">
          <span id="seen-title">Seen on</span>
        </SectionHeading>
      </div>

      <div
        data-lenis-prevent-touch
        className="relative mt-14 flex snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain px-[12vw] pb-6 [scrollbar-width:none] md:mt-20 md:justify-center md:gap-[clamp(24px,3vw,56px)] md:overflow-visible md:px-10 [&::-webkit-scrollbar]:hidden"
      >
        {/* phones: the reel first; desktop: the reel in the middle, raised */}
        {reel && <ReelCard {...reel} />}
        {stills.map((src, i) => (
          <Phone key={src} className={`md:translate-y-12 ${i === 0 ? "md:-order-1" : ""}`}>
            <Image src={src} alt="DUGAZI, worn out" fill sizes="(min-width: 768px) 300px, 76vw" className="object-cover" />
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
  const [playing, setPlaying] = useState(false);
  const [hover, setHover] = useState(true);

  useEffect(() => {
    // touch screens get "Tap to play" (set after mount so server and first paint agree)
    const id = requestAnimationFrame(() => setHover(finePointer()));
    const v = video.current!;
    const loop = () => v.currentTime > LOOP[1] && (v.currentTime = LOOP[0]);
    v.addEventListener("timeupdate", loop);
    const io = new IntersectionObserver(([e]) => !e.isIntersecting && v.pause());
    io.observe(card.current!);
    return () => {
      cancelAnimationFrame(id);
      v.removeEventListener("timeupdate", loop);
      io.disconnect();
    };
  }, []);

  const play = () => {
    const v = video.current!;
    if (v.currentTime < LOOP[0] || v.currentTime > LOOP[1]) v.currentTime = LOOP[0];
    void v.play().catch(() => {});
  };
  const pause = () => video.current!.pause();

  return (
    <div
      ref={card}
      className="group/reel shrink-0 snap-center"
      onPointerEnter={(e) => e.pointerType === "mouse" && play()}
      onPointerLeave={(e) => e.pointerType === "mouse" && pause()}
    >
      <Phone>
        <video
          ref={video}
          src={src}
          poster={poster}
          muted
          playsInline
          preload="none"
          aria-label="Creator reel: the Rugby Polo, worn out"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-[cubic-bezier(.23,1,.32,1)] group-hover/reel:scale-[1.03]"
        />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(20_4_8/0.35),transparent_22%,transparent_60%,rgb(20_4_8/0.8))]" />
        <button
          type="button"
          onClick={() => (video.current!.paused ? play() : pause())}
          aria-label={playing ? "Pause reel" : "Play reel"}
          className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-8 focus-visible:outline-cream"
        />
        <div className="pointer-events-none absolute inset-x-5 bottom-6 z-20 flex items-end justify-between gap-3">
          <div className="min-w-0 whitespace-nowrap">
            <p className="font-mono text-[11px] tracking-[0.08em] text-cream">@creator</p>
            <p className="mt-1 font-mono text-[9.5px] uppercase tracking-[0.22em] text-cream/60">Rugby Polo</p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-cream/12 px-2.5 py-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-cream backdrop-blur-md transition-opacity duration-300 ${playing ? "opacity-0" : "opacity-100"}`}
          >
            <svg viewBox="0 0 12 12" aria-hidden className="size-2 fill-current">
              <path d="M2.5 1.5v9l8-4.5z" />
            </svg>
            {hover ? "Hover to play" : "Tap to play"}
          </span>
        </div>
        <span aria-hidden className="pointer-events-none absolute right-4 top-12 z-20 rounded-full bg-black/40 px-2 py-1 font-mono text-[8.5px] uppercase tracking-[0.2em] text-cream/75">
          Muted
        </span>
      </Phone>
    </div>
  );
}
