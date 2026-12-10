"use client";

import { useEffect, useRef, useState } from "react";
import Grain from "@/components/Grain";
import Logo from "@/components/ui/Logo";
import { dprCap, hasWebGL, mountGL } from "@/lib/gl";
import { lowEnd, reducedMotion } from "@/lib/motion";
import type { FilmState } from "./film";
import { createHum } from "./hum";

// mirrors film.ts T (kept here so the page doesn't load three for the captions)
const END = 18.5;
const TITLE = 14.2;
const HIT = 8.5;
const SCENES = [
  { at: 0, label: "Cotton" },
  { at: 3.2, label: "Thread" },
  { at: 7.2, label: "Steel" },
  { at: 9.9, label: "Stitch" },
  { at: TITLE, label: "Record 03" },
];
const mmss = (s: number) => `00:${String(Math.floor(s)).padStart(2, "0")}`;

/**
 * Scene 11: the RECORD 03 drop film, made in code (film.ts). Letterboxed, full width. Plays while at least a third of it
 * is on screen, pauses when it leaves, holds on the title card at the end. Replay, pause, sound (off by default).
 * Reduced motion / low-end / no WebGL: the title card only.
 */
export default function DropFilm() {
  const root = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const caption = useRef<HTMLSpanElement>(null);
  const ctl = useRef<{ replay(): void; toggle(): void; sound(on: boolean): void } | null>(null);
  const [flat, setFlat] = useState(false);
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false);
  const [sound, setSound] = useState(false);

  useEffect(() => {
    const el = root.current!;
    const toFlat = () => {
      el.setAttribute("data-title", "");
      setFlat(true);
    };
    if (reducedMotion() || lowEnd() || !hasWebGL()) return toFlat();
    const state: FilmState = { t: 0, end: END, playing: false };
    if (process.env.NODE_ENV !== "production") Object.assign(window, { __film: state }); // dev: pin frames for screenshots
    let visible = false;
    let userPaused = false;
    let done = false;
    let shownScene = -1;
    let shownSec = -1;
    let hum: ReturnType<typeof createHum> | null = null;
    let soundOn = false;

    const paint = () => {
      const t = state.t;
      bar.current!.style.transform = `scaleX(${(t / END).toFixed(4)})`;
      const sec = Math.floor(t);
      if (sec !== shownSec) {
        shownSec = sec;
        time.current!.textContent = `${mmss(t)} / ${mmss(END)}`;
      }
      const sc = SCENES.findLastIndex((s) => t >= s.at);
      if (sc !== shownScene) {
        shownScene = sc;
        caption.current!.textContent = `0${sc + 1} — ${SCENES[sc].label}`;
      }
      el.toggleAttribute("data-title", t >= TITLE + 0.4);
    };
    // the renderer advances the clock (only while the scene is really on screen) and calls this after each step
    let before = 0;
    state.onTick = () => {
      if (before < HIT && state.t >= HIT) hum?.crackle();
      before = state.t;
      if (!done && state.t >= END) {
        done = true;
        setEnded(true);
        sync();
      }
      paint();
    };
    const sync = () => {
      state.playing = visible && !userPaused && !done;
      if (soundOn && state.playing) hum?.on();
      else hum?.off();
    };

    const gl = mountGL(
      host.current!,
      async () => {
        const { createFilm } = await import("./film");
        return createFilm({ dpr: dprCap(1.5, 1.25), state, lite: window.innerWidth < 768 });
      },
      {
        onFail: toFlat,
        onFreeze: () => void (state.dirty = true), // the still copy needs a fresh draw
      },
    );
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        sync();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    paint();

    ctl.current = {
      replay() {
        state.t = before = 0;
        done = false;
        userPaused = false;
        setEnded(false);
        setPaused(false);
        paint();
        state.dirty = true;
        gl.draw();
        sync();
      },
      toggle() {
        userPaused = !userPaused;
        setPaused(userPaused);
        sync();
      },
      sound(on) {
        soundOn = on;
        if (on && !hum) hum = createHum();
        sync();
      },
    };
    return () => {
      io.disconnect();
      gl.destroy();
      hum?.close();
      ctl.current = null;
    };
  }, []);

  const btn =
    "pointer-events-auto inline-flex h-9 items-center gap-2 rounded-full border border-cream/20 px-3.5 font-mono text-[10px] uppercase tracking-[0.2em] text-cream/80 transition-[color,border-color,transform] duration-200 hover:border-cream/50 hover:text-cream active:scale-[0.97]";

  return (
    <section
      ref={root}
      id="drop-film"
      aria-labelledby="film-title"
      className="film group/film relative h-svh min-h-[560px] overflow-hidden bg-black text-cream [--bar:64px] md:[--bar:max(64px,calc((100svh-100vw/2.39)/2))]"
    >
      {/* the window between the letterbox bars */}
      <div className="absolute inset-x-0 bottom-(--bar) top-(--bar) overflow-hidden bg-[#0d0b0a]">
        <div ref={host} aria-hidden className="absolute inset-0" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_50%,transparent_55%,rgb(0_0_0/0.55))]" />

        {/* title card */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-[24%] text-center md:justify-end md:pb-[7%] md:pt-0">
          {flat && <Logo className="film-in mb-[6%] size-[min(30svh,180px)] text-cream" title="DZ" />}
          <h2 id="film-title" className="film-in font-display text-[min(15vw,22svh)] uppercase leading-[0.86] tracking-[-0.005em]">
            Record 03
          </h2>
          <p className="film-in mt-[1.2em] font-mono text-[11px] uppercase tracking-[0.34em] text-cream/85 md:text-[12px]" style={{ transitionDelay: "120ms" }}>
            Dropping soon
          </p>
          <p
            className="film-in mt-3 inline-flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.24em] text-tan md:text-[11px]"
            style={{ transitionDelay: "220ms" }}
          >
            <span aria-hidden className="tracking-[0.4em] text-cream/40">__ · __ · ____</span>
            <span className="rounded-full border border-tan/50 px-2.5 py-1">Date TBC</span>
          </p>
        </div>
        <Grain absolute opacity={0.08} />
      </div>

      {/* top bar */}
      <div className="absolute inset-x-0 top-0 flex h-(--bar) items-end justify-between px-5 pb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-cream/50 md:px-8">
        <span>DUGAZI — Film · Record 03</span>
        {!flat && <span ref={time} className="tabular-nums">00:00 / 00:18</span>}
      </div>

      {/* bottom bar: caption, progress, controls */}
      {!flat && (
        <div className="absolute inset-x-0 bottom-0 flex h-(--bar) flex-col justify-center gap-2.5 px-5 md:px-8">
          <span aria-hidden className="relative block h-px w-full bg-cream/15">
            <span ref={bar} className="absolute inset-0 origin-left scale-x-0 bg-cream/80 will-change-transform" />
          </span>
          <div className="flex items-center justify-between gap-3">
            <span ref={caption} aria-hidden className="font-mono text-[10px] uppercase tracking-[0.24em] text-cream/50">
              01 — Cotton
            </span>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => ctl.current?.toggle()} className={`${btn} ${ended ? "hidden" : ""}`} aria-label={paused ? "Play film" : "Pause film"}>
                {paused ? (
                  <svg viewBox="0 0 12 12" aria-hidden className="size-2.5 fill-current"><path d="M2.5 1.5v9l8-4.5z" /></svg>
                ) : (
                  <svg viewBox="0 0 12 12" aria-hidden className="size-2.5 fill-current"><path d="M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z" /></svg>
                )}
                <span className="max-md:hidden">{paused ? "Play" : "Pause"}</span>
              </button>
              <button type="button" onClick={() => ctl.current?.replay()} className={btn} aria-label="Replay film">
                <svg viewBox="0 0 16 16" aria-hidden className="size-3 fill-none stroke-current stroke-[1.6]">
                  <path d="M3 8a5 5 0 1 0 1.6-3.7M3 2.5v2.8h2.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <span className="max-md:hidden">Replay</span>
              </button>
              <button
                type="button"
                aria-pressed={sound}
                onClick={() => {
                  const on = !sound;
                  setSound(on);
                  ctl.current?.sound(on);
                }}
                className={btn}
              >
                <span aria-hidden className="flex h-3 items-end gap-[2px]">
                  {[0.5, 1, 0.7].map((h, i) => (
                    <span
                      key={i}
                      className={`w-[2px] origin-bottom rounded-full bg-current ${sound ? "sound-bar" : ""}`}
                      style={{ height: `${h * 100}%`, transform: sound ? undefined : "scaleY(0.3)", animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </span>
                Sound {sound ? "on" : "off"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
