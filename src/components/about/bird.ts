// The Gandaberunda, our own stylised line: one continuous path. Only the left half is authored (from the tail tip, up
// the flank, around the wing, up the neck, around the left head to the V between the heads); the right half is the
// same curve mirrored and run backwards, so the line never lifts.
type Pt = [number, number];
type Seg = { c: Pt[]; p: Pt }; // controls (0 = line, 1 = quadratic, 2 = cubic), end point

export const BIRD_W = 400;
export const BIRD_H = 440;
const START: Pt = [200, 418];
const LEFT: Seg[] = [
  // tail fan: five pointed feathers (the centre one is shared)
  { c: [[194, 410]], p: [190, 392] },
  { c: [[186, 406]], p: [176, 414] },
  { c: [[176, 398]], p: [176, 386] },
  { c: [[166, 398]], p: [156, 404] },
  { c: [[160, 384]], p: [166, 366] },
  // flank up to the wing root
  { c: [[156, 346], [150, 326]], p: [150, 304] },
  // lower wing edge: long pointed primaries hanging down, longer toward the tip
  { c: [[144, 322]], p: [134, 344] },
  { c: [[130, 326]], p: [124, 312] },
  { c: [[118, 332]], p: [106, 352] },
  { c: [[102, 326]], p: [98, 308] },
  { c: [[90, 332]], p: [76, 356] },
  { c: [[74, 324]], p: [72, 302] },
  { c: [[62, 326]], p: [46, 348] },
  { c: [[48, 316]], p: [48, 292] },
  { c: [[34, 314]], p: [18, 330] },
  // outer wing edge, raised
  { c: [[4, 282]], p: [20, 240] },
  { c: [[30, 190]], p: [58, 166] },
  { c: [[82, 148]], p: [106, 152] },
  // upper wing edge falls back to the shoulder
  { c: [[124, 156], [134, 174]], p: [138, 198] },
  // long neck front, up to the throat
  { c: [[134, 160], [122, 116]], p: [104, 92] },
  // head facing out: lower mandible, hooked tip, upper mandible, brow
  { c: [[96, 84]], p: [82, 82] },
  { c: [[74, 82]], p: [68, 92] },
  { c: [[62, 72]], p: [76, 62] },
  { c: [[92, 50]], p: [114, 50] },
  // small swept crest
  { c: [[126, 44]], p: [142, 36] },
  { c: [[142, 50]], p: [136, 62] },
  // back of the neck down to the V between the heads
  { c: [[142, 92], [158, 126]], p: [180, 132] },
  { c: [[192, 136]], p: [200, 134] },
];

const f = ([x, y]: Pt) => `${+x.toFixed(2)} ${+y.toFixed(2)}`;
const cmd = (s: Seg) => (s.c.length === 2 ? "C" : s.c.length === 1 ? "Q" : "L") + [...s.c, s.p].map(f).join(" ");

/** The whole bird as one SVG path (closed back at the tail tip). */
export function birdPath() {
  const mirror = ([x, y]: Pt): Pt => [BIRD_W - x, y];
  const pts = [START, ...LEFT.map((s) => s.p)];
  // right half: walk the left half backwards, mirrored (controls reversed per segment)
  const right: Seg[] = LEFT.map((s, i) => ({ c: [...s.c].reverse().map(mirror), p: mirror(pts[i]) })).reverse();
  return `M${f(START)}` + [...LEFT, ...right].map(cmd).join("") + "Z";
}

/** The eyes: one small loop each, drawn last (a stitch, not a lift: they appear as the line completes). */
export const BIRD_EYES: Pt[] = [
  [98, 66],
  [BIRD_W - 98, 66],
];
