"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import Grain from "@/components/Grain";
import Button from "@/components/ui/Button";
import Logo from "@/components/ui/Logo";
import SectionHeading from "@/components/ui/SectionHeading";

const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i;

/**
 * Scene 14a: DZ Circle signup. Burgundy glass, email + magnetic Join. No backend: the email is checked, then a thread
 * stitches a checkmark and "You're in." Nothing is sent or stored.
 */
export default function DzCircle({
  title = "Join the DZ Circle",
  sub = "10% off your first order. Drops before anyone else.",
}: {
  title?: string;
  sub?: string;
}) {
  const [state, setState] = useState<"idle" | "error" | "done">("idle");
  const [shake, setShake] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!EMAIL.test(input.current!.value.trim())) {
      setState("error");
      setShake((n) => n + 1);
      input.current!.focus();
      return;
    }
    setState("done");
  };

  return (
    <section id="dz-circle" aria-labelledby="circle-title" className="cv-flow relative overflow-hidden bg-burgundy px-5 py-24 text-cream md:py-36">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(50%_60%_at_20%_20%,#9b0a2d_0%,transparent_70%),radial-gradient(45%_55%_at_85%_90%,#4b0a14_0%,transparent_70%)]" />
      <Logo className="pointer-events-none absolute -right-[8vw] top-1/2 size-[min(70vw,760px)] -translate-y-1/2 text-cream/[0.05]" title="" />

      <div className="glass relative mx-auto max-w-[920px] px-6 py-12 md:px-16 md:py-16">
        <SectionHeading eyebrow="DZ Circle" sub={sub} align="center">
          <span id="circle-title">{title}</span>
        </SectionHeading>

        <div className="relative mx-auto mt-10 min-h-[132px] max-w-[560px] md:mt-12">
          {state !== "done" ? (
            <form noValidate onSubmit={submit} className="circle-form">
              <div key={shake} className={`flex flex-col gap-3 sm:flex-row sm:items-center ${state === "error" ? "circle-shake" : ""}`}>
                <label htmlFor={id} className="sr-only">
                  Email address
                </label>
                <input
                  ref={input}
                  id={id}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="your@email.com"
                  aria-invalid={state === "error"}
                  aria-describedby={`${id}-msg`}
                  onChange={() => state === "error" && setState("idle")}
                  className="h-13 min-w-0 shrink-0 sm:flex-1 rounded-full border border-cream/25 bg-cream/[0.06] px-6 text-[16px] text-cream placeholder:text-cream/40 outline-none transition-[border-color,background-color] duration-200 focus:border-cream/70 focus:bg-cream/[0.1] aria-[invalid=true]:border-[#ffb4a8]"
                />
                <Button type="submit" className="shrink-0">
                  Join
                  <svg viewBox="0 0 16 16" aria-hidden className="size-3.5 fill-none stroke-current stroke-[1.6]">
                    <path d="M2 8h11M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Button>
              </div>
              <p id={`${id}-msg`} role="status" className="mt-4 min-h-5 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-cream/60">
                {state === "error" ? <span className="text-[#ffcfc6]">That email doesn&apos;t look right.</span> : "Only cotton. Only drops. No noise."}
              </p>
            </form>
          ) : (
            <div role="status" className="circle-done flex flex-col items-center text-center">
              <svg viewBox="0 0 96 96" aria-hidden className="size-24">
                <defs>
                  <mask id={`${id}-m`} maskUnits="userSpaceOnUse">
                    <circle cx="48" cy="48" r="42" pathLength={1} className="circle-draw" fill="none" stroke="#fff" strokeWidth="8" transform="rotate(-90 48 48)" />
                    <path d="M29 49.5l12.5 12.5L68 35" pathLength={1} className="circle-draw circle-draw-2" fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
                  </mask>
                </defs>
                {/* running stitches, revealed by the mask as the thread goes */}
                <g mask={`url(#${id}-m)`} fill="none" stroke="#fff3d6" strokeLinecap="round">
                  <circle cx="48" cy="48" r="42" strokeWidth="2" strokeDasharray="7 5" opacity="0.7" />
                  <path d="M29 49.5l12.5 12.5L68 35" strokeWidth="3.2" strokeDasharray="6 4.5" strokeLinejoin="round" />
                </g>
              </svg>
              <p className="circle-line mt-6 font-display text-[clamp(44px,6vw,72px)] uppercase leading-none">You&apos;re in.</p>
              <p className="circle-line mt-3 font-mono text-[10px] uppercase tracking-[0.22em] text-cream/55" style={{ animationDelay: "0.9s" }}>
                Demo signup — nothing was sent or stored
              </p>
            </div>
          )}
        </div>
      </div>
      <Grain absolute opacity={0.07} />
    </section>
  );
}
