"use client";

import { useEffect, useRef, useState } from "react";
import Grain from "@/components/Grain";
import Logo from "@/components/ui/Logo";
import { dropDate } from "@/data/drop";
import { dprCap, hasWebGL, mountGL } from "@/lib/gl";
import { lowEnd, reducedMotion } from "@/lib/motion";
import type { FilmState } from "./film";
import { createHum } from "./hum";
import { near } from "@/lib/near";

// mirrors film.ts T (kept here so the page doesn't load three for the captions)
const END = 20.5;
const TITLE = 15.4;
const HIT = 9.5;
const SCENES = [
  { at: 0, label: "Cotton" },
  { at: 4, label: "Thread" },
  { at: 8.2, label: "Workshop" },
  { at: 10.9, label: "Stitch" },
  { at: TITLE, label: "Record 03" },
];
/** One line per scene (the stitch scene's focal point is the mark itself). `mid`: dead centre, else the lower third. */
const LINES = [
  { from: 0.7, to: 3.6, text: "It starts with cotton.", mid: true },
  { from: 5.2, to: 7.9, text: "Spun soft." },
  { from: 9.9, to: 12.6, text: "Made like my father made things." },
];
const mmss = (s: number) => `00:${String(Math.floor(s)).padStart(2, "0")}`;

/**
 * Scene 11: the RECORD 03 drop film, made in code (film.ts). Letterboxed, full width. Plays while at least a third of it
 * is on screen, pauses when it leaves, holds on the title card at the end. Replay, pause, sound (off by default).
 * Reduced motion / low-end / no WebGL: the title card only.
 */
export default function DropFilm({ id = "drop-film" }: { id?: string }) {
  const root = useRef<HTMLElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const caption = useRef<HTMLSpanElement>(null);
  const lines = useRef<HTMLParagraphElement[]>([]);
  const ctl = useRef<{ replay(): void; toggle(): void; sound(on: boolean): void } | null>(null);
  const [flat, setFlat] = useState(false);
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false);
  const [sound, setSound] = useState(false);

  useEffect(() => near(root.current, () => {
    const el = root.current!;
    const toFlat = () => {
      el.setAttribute("data-title", "");
      setFlat(true);
    };
    if (reducedMotion() || lowEnd() || !hasWebGL()) return toFlat();
    const state: FilmState = { t: 0, end: END, playing: false };
    // dev, or ?film-debug: window.__film pins exact frames for screenshots
    if (process.env.NODE_ENV !== "production" || location.search.includes("film-debug")) Object.assign(window, { __film: state });
    let visible = false;
    let userPaused = false;
    let done = false;
    let shownScene = -1;
    let shownSec = -1;
    let shownLine = -2;
    const times = el.querySelectorAll("[data-time]");
    let hum: ReturnType<typeof createHum> | null = null;
    let soundOn = false;

    const paint = () => {
      const t = state.t;
      bar.current!.style.transform = `scaleX(${(t / END).toFixed(4)})`;
      const sec = Math.floor(t);
      if (sec !== shownSec) {
        shownSec = sec;
        for (const n of times) n.textContent = `${mmss(t)} / ${mmss(END)}`;
      }
      const sc = SCENES.findLastIndex((s) => t >= s.at);
      if (sc !== shownScene) {
        shownScene = sc;
        caption.current!.textContent = `0${sc + 1} — ${SCENES[sc].label}`;
      }
      const ln = LINES.findIndex((l) => t >= l.from && t < l.to);
      if (ln !== shownLine) {
        shownLine = ln;
        lines.current.forEach((p, i) => p.toggleAttribute("data-on", i === ln));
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
  }), []);

  const btn =
    "pointer-events-auto inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-cream/20 px-3.5 font-mono text-[10px] uppercase tracking-[0.2em] text-cream/80 transition-[color,border-color,transform] duration-200 hover:border-cream/50 hover:text-cream active:scale-[0.97]";
  const date = dropDate();

  return (
    <section
      ref={root}
      id={id}
      data-hide-header
      aria-labelledby={`${id}-title`}
      className="cv film group/film relative h-svh min-h-[560px] overflow-hidden bg-black text-cream [--bar:76px] md:[--bar:max(104px,calc((100svh-100vw/2.39)/2))]"
    >
      {/* the window between the letterbox bars */}
      <div className="absolute inset-x-0 bottom-(--bar) top-(--bar) overflow-hidden bg-nero">
        <div ref={host} aria-hidden className="absolute inset-0" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_50%,transparent_52%,rgb(10_4_5/0.6))]" />

        {/* one line per scene, Instrument Serif italic: centred for cotton, lower third after (the thread spins in the centre) */}
        {!flat &&
          LINES.map((l, i) => (
            <p
              key={l.text}
              ref={(n) => void (n && (lines.current[i] = n))}
              aria-hidden
              className={`film-line pointer-events-none absolute inset-x-6 text-center font-serif italic leading-[1.05] text-cream [text-shadow:0_2px_24px_rgb(20_18_17/0.6)] ${
                l.mid ? "top-1/2 -mt-[0.6em] text-[clamp(30px,4.6vw,68px)]" : "bottom-[6%] text-[clamp(24px,3vw,44px)]"
              }`}
            >
              {l.text}
            </p>
          ))}

        {/* title card */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pt-[24%] text-center md:justify-end md:pb-[7%] md:pt-0">
          {flat && <Logo className="film-in mb-[6%] size-[min(30svh,180px)] text-cream" title="DZ" />}
          <h2 id={`${id}-title`} className="film-in film-title relative font-display text-[min(15vw,22svh)] uppercase leading-[0.86] tracking-[-0.005em]">
            Record 03
            {/* a light sweeps across the letters once, after they land */}
            <span aria-hidden className="film-sweep absolute inset-0">
              Record 03
            </span>
          </h2>
          <p className="film-in mt-[1.2em] font-mono text-[11px] uppercase tracking-[0.34em] text-cream/85 md:text-[12px]" style={{ transitionDelay: "120ms" }}>
            Dropping soon
          </p>
          <p
            className="film-in mt-3 inline-flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.24em] text-tan md:text-[11px]"
            style={{ transitionDelay: "220ms" }}
          >
            {date ? (
              <span className="rounded-full border border-tan/50 px-2.5 py-1 text-cream">{date}</span>
            ) : (
              <>
                <span aria-hidden className="tracking-[0.4em] text-cream/40">__ · __ · ____</span>
                <span className="rounded-full border border-tan/50 px-2.5 py-1">Date TBC</span>
              </>
            )}
          </p>
        </div>
        <Grain absolute opacity={0.08} />
      </div>

      {/* top bar: kept below the header's zone (the header also slides away while the film is in view) */}
      <div className="absolute inset-x-0 top-0 flex h-(--bar) items-end justify-between px-5 pb-3 font-mono text-[10px] uppercase tracking-[0.24em] text-cream/50 max-md:hidden md:px-8">
        <span>DUGAZI — Film · Record 03</span>
        {!flat && <span data-time className="tabular-nums">00:00 / 00:20</span>}
      </div>

      {/* bottom bar: scene label, progress line, controls */}
      {!flat && (
        <div className="absolute inset-x-0 bottom-0 flex h-(--bar) flex-col justify-center gap-2.5 px-5 md:px-8">
          <span aria-hidden className="relative block h-px w-full bg-cream/15">
            <span ref={bar} className="absolute inset-0 origin-left scale-x-0 bg-cream/80 will-change-transform" />
          </span>
          <div className="flex items-center justify-between gap-3">
            <span aria-hidden className="flex min-w-0 flex-col gap-1 font-mono text-[10px] uppercase tracking-[0.24em] text-cream/55">
              <span ref={caption}>01 — Cotton</span>
              <span data-time className="tabular-nums text-cream/60 md:hidden">00:00 / 00:20</span>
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
                aria-label={sound ? "Sound on" : "Sound off"}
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
                <span className="max-md:hidden">Sound {sound ? "on" : "off"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
