/**
 * Spring swing for hanging pieces, run on the compositor: no style writes per frame (a per-frame inline transform
 * restyled each hanger's whole subtree, ~5 ms a frame on a mid phone).
 *  - rest: a slow out-of-sync CSS sway on `rotate` (.rail-swing in globals.css), paused off screen
 *  - kick: a damped pendulum played as Web Animations keyframes on `transform` (separate from `rotate`, so the two
 *    add up). A new kick starts from the current angle + velocity of the analytic solution, so swings stay
 *    continuous: θ(t) = e^(−ζωt)·(θ0·cos ω_d t + (v0 + ζωθ0)/ω_d · sin ω_d t)
 *  - the tag gets a softer pendulum the other way (it lags the hanger)
 */
type Osc = { t0: number; a0: number; v0: number; anim: Animation | null };
type P = { root: HTMLElement; swing: HTMLElement; tag: HTMLElement | null; hot: boolean; h: Osc; t: Osc };

const HANGER = { w: 2 * Math.PI * 1.1, z: 0.11 }; // ~1.1 Hz, light damping: a few visible swings
const TAG = { w: 2 * Math.PI * 0.8, z: 0.07 };
const STEPS = 48;

function state(o: Osc, s: typeof HANGER, now: number) {
  const t = (now - o.t0) / 1000;
  const wd = s.w * Math.sqrt(1 - s.z * s.z);
  const e = Math.exp(-s.z * s.w * t);
  const B = (o.v0 + s.z * s.w * o.a0) / wd;
  const c = Math.cos(wd * t);
  const n = Math.sin(wd * t);
  const a = e * (o.a0 * c + B * n);
  const v = -s.z * s.w * a + e * (-o.a0 * wd * n + B * wd * c);
  return { a, v };
}

function kick(el: HTMLElement, o: Osc, s: typeof HANGER, dv: number) {
  const now = performance.now();
  const { a, v } = o.anim ? state(o, s, now) : { a: 0, v: 0 };
  o.anim?.cancel();
  o.t0 = now;
  o.a0 = a;
  o.v0 = v + dv;
  const dur = Math.min(6, 4.6 / (s.z * s.w)); // until the swing is < 1% of its size
  const frames = Array.from({ length: STEPS + 1 }, (_, i) => {
    const { a: ai } = state(o, s, now + (dur * 1000 * i) / STEPS);
    return { transform: `rotate(${(i === STEPS ? 0 : ai).toFixed(3)}deg)` };
  });
  o.anim = el.animate(frames, { duration: dur * 1000, easing: "linear" });
  o.anim.onfinish = () => (o.anim = null);
}

const osc = (): Osc => ({ t0: 0, a0: 0, v0: 0, anim: null });

export class Sway {
  private ps: P[] = [];
  private still: boolean;

  constructor(still: boolean) {
    this.still = still;
  }

  add(root: HTMLElement) {
    this.ps.push({
      root,
      swing: root.querySelector<HTMLElement>("[data-swing]")!,
      tag: root.querySelector<HTMLElement>("[data-tag]"),
      hot: false,
      h: osc(),
      t: osc(),
    });
  }

  /** dir: −1 / 1 = which way the pointer came from */
  hot(root: HTMLElement, on: boolean, dir = 1) {
    const p = this.ps.find((x) => x.root === root);
    if (!p) return;
    if (on && !p.hot && !this.still) {
      kick(p.swing, p.h, HANGER, dir * 34);
      if (p.tag) kick(p.tag, p.t, TAG, -dir * 70);
    }
    p.hot = on;
  }

  /** the whole rail moved (drag release): pieces on screen swing against the motion */
  push(deg: number) {
    if (this.still || Math.abs(deg) < 0.4) return;
    const vw = innerWidth;
    for (const p of this.ps) {
      const r = p.swing.getBoundingClientRect();
      if (r.right > -200 && r.left < vw + 200) kick(p.swing, p.h, HANGER, deg * (0.8 + Math.random() * 0.4));
    }
  }

  destroy() {
    for (const p of this.ps) {
      p.h.anim?.cancel();
      p.t.anim?.cancel();
    }
    this.ps = [];
  }
}
