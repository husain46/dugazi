/**
 * The drop film's sound, generated (no files): a soft low hum (two sines + brown noise, slow swell) and a spark
 * crackle for the hit. Made on the first "Sound on" tap, so browsers allow it.
 */
export function createHum() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  const tone = (f: number, g: number) => {
    const o = ctx.createOscillator();
    const v = ctx.createGain();
    o.frequency.value = f;
    v.gain.value = g;
    o.connect(v).connect(master);
    o.start();
    return o;
  };
  const oscs = [tone(55, 0.5), tone(110.4, 0.16), tone(164.8, 0.05)];

  // brown noise, low-passed: the room
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    d[i] = last * 3.5;
  }
  const room = ctx.createBufferSource();
  room.buffer = buf;
  room.loop = true;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 320;
  const rg = ctx.createGain();
  rg.gain.value = 0.5;
  room.connect(lp).connect(rg).connect(master);
  room.start();

  // a slow swell so it breathes
  const lfo = ctx.createOscillator();
  const depth = ctx.createGain();
  lfo.frequency.value = 0.12;
  depth.gain.value = 0.015;
  lfo.connect(depth).connect(master.gain);
  lfo.start();

  const ramp = (to: number, s: number) => {
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(to, now + s);
  };

  return {
    on: () => {
      void ctx.resume();
      ramp(0.07, 1.2);
    },
    off: () => ramp(0, 0.4),
    /** Sparks: a bright crackle that decays over ~1.2 s. */
    crackle: () => {
      if (master.gain.value < 0.01) return;
      const n = ctx.createBufferSource();
      const b = ctx.createBuffer(1, ctx.sampleRate * 1.4, ctx.sampleRate);
      const c = b.getChannelData(0);
      for (let i = 0; i < c.length; i++) c[i] = Math.random() < 0.06 ? (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.45)) : 0;
      n.buffer = b;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 3200;
      bp.Q.value = 0.7;
      const g = ctx.createGain();
      g.gain.value = 2.4;
      n.connect(bp).connect(g).connect(master);
      n.start();
    },
    close: () => {
      for (const o of [...oscs, lfo]) o.stop();
      room.stop();
      void ctx.close();
    },
  };
}
