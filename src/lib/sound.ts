import { create } from "zustand";
import type { Howl as HowlType } from "howler";

export type Sfx = "swoosh" | "tick" | "bag";

const KEY = "dz-sound";

type SoundState = { enabled: boolean; toggle: () => void; hydrate: () => void };

/** Sound is off by default. The choice is kept in localStorage. */
export const useSound = create<SoundState>((set, get) => ({
  enabled: false,
  toggle: () => {
    const enabled = !get().enabled;
    localStorage.setItem(KEY, enabled ? "1" : "0");
    set({ enabled });
    if (enabled) play("tick");
  },
  hydrate: () => set({ enabled: localStorage.getItem(KEY) === "1" }),
}));

const VOLUME: Record<Sfx, number> = { swoosh: 0.35, tick: 0.25, bag: 0.4 };
const howls: Partial<Record<Sfx, HowlType>> = {};

/** Play a sound if sound is on. Loads Howler and the file lazily; falls back to a generated tone if the mp3 is missing. */
export async function play(name: Sfx) {
  if (!useSound.getState().enabled) return;
  let h = howls[name];
  if (!h) {
    const { Howl } = await import("howler");
    h = new Howl({
      src: [`/assets/sfx/${name}.mp3`],
      volume: VOLUME[name],
      onloaderror: () => {
        howls[name] = new Howl({ src: [tone(name)], format: ["wav"], volume: VOLUME[name] });
        howls[name]!.play();
      },
    });
    howls[name] = h;
  }
  h.play();
}

/* ---------- placeholder tones (used until real sfx land in public/assets/sfx) ---------- */

const RATE = 22050;

function tone(name: Sfx) {
  const len = Math.floor(RATE * (name === "swoosh" ? 0.55 : name === "tick" ? 0.04 : 0.32));
  const pcm = new Float32Array(len);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const t = i / RATE;
    const p = i / len;
    if (name === "swoosh") {
      // fabric swoosh: noise through a lowpass that opens then closes
      const cutoff = 0.04 + 0.3 * Math.sin(Math.PI * p);
      lp += cutoff * (Math.random() * 2 - 1 - lp);
      pcm[i] = lp * Math.sin(Math.PI * p) ** 2 * 1.6;
    } else if (name === "tick") {
      pcm[i] = Math.sin(2 * Math.PI * 2200 * t) * Math.exp(-t * 140) * 0.6;
    } else {
      // bag: soft two-note drop
      const f = t < 0.09 ? 660 : 990;
      const local = t < 0.09 ? t : t - 0.09;
      pcm[i] = Math.sin(2 * Math.PI * f * t) * Math.exp(-local * 18) * 0.45;
    }
  }
  return wav(pcm);
}

function wav(pcm: Float32Array) {
  const buf = new DataView(new ArrayBuffer(44 + pcm.length * 2));
  const str = (o: number, s: string) => [...s].forEach((c, i) => buf.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  buf.setUint32(4, 36 + pcm.length * 2, true);
  str(8, "WAVEfmt ");
  buf.setUint32(16, 16, true);
  buf.setUint16(20, 1, true);
  buf.setUint16(22, 1, true);
  buf.setUint32(24, RATE, true);
  buf.setUint32(28, RATE * 2, true);
  buf.setUint16(32, 2, true);
  buf.setUint16(34, 16, true);
  str(36, "data");
  buf.setUint32(40, pcm.length * 2, true);
  pcm.forEach((v, i) => buf.setInt16(44 + i * 2, Math.max(-1, Math.min(1, v)) * 0x7fff, true));
  let bin = "";
  new Uint8Array(buf.buffer).forEach((b) => (bin += String.fromCharCode(b)));
  return `data:audio/wav;base64,${btoa(bin)}`;
}
