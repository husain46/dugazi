"use client";

import { useState } from "react";
import Grain from "@/components/Grain";
import Button from "@/components/ui/Button";
import Glass from "@/components/ui/Glass";
import Hotspot from "@/components/ui/Hotspot";
import LineCard from "@/components/ui/LineCard";
import Logo from "@/components/ui/Logo";
import Marquee from "@/components/ui/Marquee";
import PriceTag from "@/components/ui/PriceTag";
import Scramble from "@/components/ui/Scramble";
import SectionHeading from "@/components/ui/SectionHeading";
import SizeChips from "@/components/ui/SizeChips";
import SlashLabel from "@/components/ui/SlashLabel";
import { getProduct } from "@/data/products";
import Turntable, { type TurnData } from "@/components/product/Turntable";
import { addToBag } from "@/lib/flyToBag";

type Tone = "burgundy" | "cream" | "nero";

const SURFACES: Record<Tone, string> = {
  burgundy: "bg-[radial-gradient(120%_80%_at_75%_20%,#8a1428_0%,var(--color-burgundy)_40%,var(--color-wine)_100%)] text-cream",
  cream: "bg-cream text-nero",
  nero: "bg-[radial-gradient(70%_60%_at_50%_0%,#3a2a22_0%,var(--color-nero)_70%)] text-cream",
};

const rugby = getProduct("heritage-rugby-polo")!;
const jogger = getProduct("authentic-jogger")!;
const osseous = getProduct("osseous-tee")!;

export default function Lab({ turns }: { turns: Record<string, TurnData> }) {
  const [deg, setDeg] = useState<number | undefined>(undefined);

  return (
    <main>
      <section className="bg-wine px-6 pb-16 pt-36 text-cream md:px-10">
        <div className="mx-auto max-w-[1400px]">
          <SlashLabel parts={["Lab", "Prompt 01", "Design system"]} className="text-tan" />
          <h1 className="mt-6 font-display text-[clamp(64px,12vw,200px)] uppercase leading-[0.86]">Components</h1>
          <p className="mt-4 max-w-[52ch] font-serif text-2xl italic text-cream-2">Every piece, on burgundy, cream and nero. Hidden page — not linked.</p>
        </div>
      </section>
      {(["burgundy", "cream", "nero"] as Tone[]).map((t) => (
        <Kit key={t} tone={t} onAdd={() => addToBag([{ slug: rugby.slug, colour: rugby.colours[0], size: "M" }], new DOMRect(innerWidth / 2, innerHeight / 2, 0, 0))} />
      ))}
      <section className="bg-nero px-6 py-20 text-cream md:px-10">
        <div className="mx-auto max-w-[1400px]">
          <SlashLabel parts={["Lab", "Prompt 05", "360° turn (product page, prompt 09)"]} className="text-tan" />
          <label className="mt-6 flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.2em] text-cream-2">
            Scrub (scroll drives this in 09)
            <input
              data-scrub
              type="range"
              min={0}
              max={360}
              value={deg ?? 0}
              onChange={(e) => setDeg(+e.target.value)}
              className="w-64 accent-[var(--color-burgundy)]"
            />
            <span className="w-12 text-cream">{deg ?? "spin"}°</span>
            <button type="button" onClick={() => setDeg(undefined)} className="rounded-full px-3 py-1 ring-1 ring-cream/40">
              Spin / drag
            </button>
          </label>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {Object.entries(turns).map(([slug, d]) => (
              <div key={slug} className="relative overflow-hidden rounded-[18px] ring-1 ring-cream/10">
                <Turntable data={d} angle={deg} className="block h-[78svh] w-full cursor-grab active:cursor-grabbing" />
                <p className="pointer-events-none absolute left-4 top-4 font-mono text-[10px] uppercase tracking-[0.24em] text-cream-2">
                  {getProduct(slug)?.name} / {d.type === "frames" ? "72 frames, even by angle" : "front + back, turned in WebGL"}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

function Kit({ tone, onAdd }: { tone: Tone; onAdd: () => void }) {
  const light = tone === "cream";
  const btnTone = light ? "light" : "dark";
  const muted = light ? "text-burgundy" : "text-tan";

  return (
    <section data-theme={light ? "light" : undefined} className={`relative overflow-hidden px-6 py-24 md:px-10 md:py-32 ${SURFACES[tone]}`}>
      {!light && <Grain absolute opacity={0.08} />}
      <div className="relative mx-auto max-w-[1400px] space-y-24">
        <Row label={`${tone} / section heading`} muted={muted}>
          <SectionHeading eyebrow="Record 03 / SS '26" sub="Gets softer every wash.">
            Only cotton
            <br />
            allowed.
          </SectionHeading>
        </Row>

        <Row label="Logo / buttons" muted={muted}>
          <div className="flex flex-wrap items-center gap-8">
            <Logo className={`size-16 ${light ? "text-navy" : "text-cream"}`} />
            <Logo variant="badge" className="size-16" />
            <Button onClick={onAdd}>Add to bag</Button>
            <Button variant="ghost" tone={btnTone} href="/shop">
              Shop Record 03 <span aria-hidden>→</span>
            </Button>
            {light && (
              <Button tone="light" href="/drop">
                The drop
              </Button>
            )}
          </div>
        </Row>

        <Row label="Glass panel / slash labels / size chips" muted={muted}>
          <div className="relative grid gap-8 md:grid-cols-2">
            <div aria-hidden className="absolute -left-10 top-6 size-64 rounded-full bg-burgundy blur-2xl" />
            <Glass className={`max-w-md ${light ? "text-nero" : ""}`}>
              <SlashLabel parts={["Cotton", `${osseous.gsm} GSM`]} />
              <p className="mt-4 font-display text-5xl uppercase">
                <Scramble text={osseous.name} />
              </p>
              <p className="mt-3 font-serif text-xl italic opacity-80">Preshrunk. Water-based inks.</p>
              <div className="mt-6">
                <SizeChips soldOut={["XXL"]} tone={light ? "light" : "dark"} />
              </div>
            </Glass>
            <div className="flex flex-col items-start justify-center gap-5">
              <SlashLabel parts={["Cotton", "240 GSM"]} />
              <SlashLabel parts={["Record 03", "SS '26"]} />
              <SlashLabel parts={["Made in India", "Preshrunk", "Combed"]} className={muted} />
              <p className="font-display text-4xl uppercase">
                <Scramble text="Born on the court" />
              </p>
              <p className="font-mono text-xs uppercase tracking-[0.2em] opacity-60">↑ hover to re-scramble</p>
            </div>
          </div>
        </Row>

        <Row label="Price tags / hotspots / line cards" muted={muted}>
          <div className="grid items-start gap-12 md:grid-cols-[auto_1fr]">
            <div className="flex flex-wrap items-start gap-6 md:gap-8">
              <PriceTag price={rugby.price} name={rugby.name} meta={`${rugby.gsm} GSM`} string={90} />
              <PriceTag price={jogger.price} name={jogger.name} meta="Cotton / Black" string={40} />
              <div className="flex flex-col items-center gap-3 pt-6">
                <div className={`rounded-full p-2 ${light ? "bg-nero" : ""}`}>
                  <Hotspot label="Hotspot demo" />
                </div>
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] opacity-60">Hotspot</span>
              </div>
            </div>
            <div className="relative mx-auto aspect-[3/4] w-full max-w-[420px]">
              <div className={`absolute inset-0 overflow-hidden rounded-[18px] ${light ? "bg-nero" : "bg-black/25"}`}>
                <Grain absolute opacity={0.07} />
                <Figure />
              </div>
              <LineCard x={30} y={34} name={rugby.name} price={rugby.price} meta={`${rugby.gsm} GSM`} />
              <LineCard x={70} y={70} name={jogger.name} price={jogger.price} meta={`${jogger.gsm} GSM`} side="left" />
              <p className="absolute bottom-4 left-4 font-mono text-[10px] uppercase tracking-[0.2em] text-cream/60">Hover / tap the dots</p>
            </div>
          </div>
        </Row>
      </div>

      <Marquee
        items={["100% combed cotton", "Preshrunk", "Made in India", "Gets softer every wash"]}
        className={`relative mt-28 border-y py-6 font-display text-[clamp(40px,7vw,104px)] uppercase leading-none ${light ? "border-nero/15 text-burgundy" : "border-cream/15"}`}
      />
    </section>
  );
}

function Row({ label, muted, children }: { label: string; muted: string; children: React.ReactNode }) {
  return (
    <div>
      <p className={`mb-8 font-mono text-[11px] uppercase tracking-[0.24em] ${muted}`}>{label}</p>
      {children}
    </div>
  );
}

/** Placeholder model: polo + jogger silhouette under a warm spotlight. */
function Figure() {
  return (
    <svg viewBox="0 0 300 400" className="absolute inset-0 size-full" aria-hidden>
      <defs>
        <radialGradient id="spot" cx="50%" cy="10%" r="80%">
          <stop offset="0" stopColor="#ffdca0" stopOpacity=".28" />
          <stop offset="1" stopColor="#ffdca0" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="polo" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#efe2c2" />
          <stop offset="1" stopColor="#c9b68e" />
        </linearGradient>
      </defs>
      <rect width="300" height="400" fill="url(#spot)" />
      <ellipse cx="150" cy="384" rx="80" ry="8" fill="#000" opacity=".45" />
      <circle cx="150" cy="58" r="20" fill="#2b2522" />
      <path d="M100 96q50-18 100 0l32 96-24 8-14-48v84H106v-84l-14 48-24-8z" fill="url(#polo)" />
      <path d="M100 118h100M102 140h96M104 162h92" stroke="#800020" strokeWidth="9" opacity=".75" />
      <path d="M136 92l14 20 14-20" fill="none" stroke="#800020" strokeWidth="3" />
      <path d="M106 236h88l-4 144h-30l-10-112-10 112h-30z" fill="#1d1a18" />
    </svg>
  );
}
