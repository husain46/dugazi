// Scene 11 renderer (lazy-loaded with three): the RECORD 03 drop film, built in code.
// One continuous shot, everything a pure function of the film clock (pause, replay and stills are exact):
//   01 cotton fibres drift through a burgundy light beam (depth of field) → 02 they gather into a cream thread that
//   spins in the centre with a light streak → 03 the thread dives at a dark steel wall, its hot tip throws orange sparks
//   (the only orange in the film) → 04 the tip stitches the DZ mark big in the centre → 05 the steel floods burgundy,
//   the camera pulls back for the title card.
// Grade: nero #141211 shadows, deep wine #4B0A14 → burgundy #800020 light, cream #FFF3D6 fibres + thread.
import * as THREE from "three";
import type { Live } from "@/lib/gl";
import { DZ_PATHS } from "@/components/ui/Logo";

/** Beat times in seconds. DropFilm.tsx mirrors the ones it needs (captions, lines, title, end). */
export const T = { gather: 4, coil: 6.2, dive: 8.2, hit: 9.5, stitch: 10.9, stitched: 14.8, title: 15.4, end: 20.5 };
/**
 * The film clock (seconds). It only advances inside frame(), i.e. while the scene is really on screen: the film never
 * runs ahead behind a loading or frozen canvas. `onTick` runs after each advance; `dirty` forces a redraw.
 */
export type FilmState = { t: number; end: number; playing: boolean; dirty?: boolean; onTick?: () => void };

const DZ_SCALE = 0.046; // logo units → world
const DZ_N = 1024; // samples along the mark
const TAIL = 7; // thread length off the wall, world units
const TAIL_DIR = new THREE.Vector3(0.55, 0.62, 1).normalize();
const DZ_START = { x: (24 - 50.65) * DZ_SCALE, y: -(78 - 51.3) * DZ_SCALE }; // where the tip hits the steel
const f3 = (v: number[]) => `vec3(${v.map((x) => x.toFixed(4)).join(", ")})`;

// ---------- shared GLSL: timing, palette, the mark lookup ----------
const COMMON = /* glsl */ `
uniform float uTime;
uniform sampler2D uDZ;   // x, y, visible (1 = on the wall, 0 = a jump behind it)
uniform float uDZLen;    // total arc length (world units)
const float T_GATHER = ${T.gather.toFixed(2)}, T_COIL = ${T.coil.toFixed(2)}, T_DIVE = ${T.dive.toFixed(2)};
const float T_HIT = ${T.hit.toFixed(2)}, T_STITCH = ${T.stitch.toFixed(2)}, T_STITCHED = ${T.stitched.toFixed(2)}, T_TITLE = ${T.title.toFixed(2)};
const vec3 TAIL_DIR = vec3(${TAIL_DIR.x.toFixed(4)}, ${TAIL_DIR.y.toFixed(4)}, ${TAIL_DIR.z.toFixed(4)});
const vec3 NERO = ${f3([0.078, 0.071, 0.067])}, WINE = ${f3([0.294, 0.039, 0.078])}, BURG = ${f3([0.502, 0.0, 0.125])};
const vec3 CREAM = ${f3([1, 0.953, 0.839])};
float ease(float x) { x = clamp(x, 0., 1.); return x < .5 ? 4. * x * x * x : 1. - pow(-2. * x + 2., 3.) / 2.; }
float easeOut(float x) { x = clamp(x, 0., 1.); return 1. - pow(1. - x, 3.); }
// stitched length at time t (eased so the needle starts and lands softly)
float drawn(float t) { return ease((t - T_STITCH) / (T_STITCHED - T_STITCH)) * uDZLen; }
vec3 dz(float s) {
  float f = clamp(s / uDZLen, 0., 1.) * ${(DZ_N - 1).toFixed(1)};
  float i = floor(f);
  vec3 a = texture2D(uDZ, vec2((i + .5) / ${DZ_N.toFixed(1)}, .5)).xyz;
  vec3 b = texture2D(uDZ, vec2((min(i + 1., ${(DZ_N - 1).toFixed(1)}) + .5) / ${DZ_N.toFixed(1)}, .5)).xyz;
  return mix(a, b, f - i);
}
vec3 tipAt(float t) { return vec3(dz(drawn(t)).xy, .02); }
// the spinning coil (the thread being spun from the fibres), dead centre
vec3 coil(float u, float t) {
  float r = mix(.9, .3, easeOut((t - T_GATHER) / 4.)) * (1. - .3 * u);
  float a = u * 6.283 * 4.5 - t * 2.4;
  return vec3(cos(a) * r, mix(1.18, -1.18, u) + sin(t * .7) * .05, sin(a) * r + .6);
}
float hash(float n) { return fract(sin(n) * 43758.5453); }
// the light beam through the room (scene 1-2): a soft shaft from top-left, falling off toward the floor
float beamAt(vec2 p) {
  vec2 dir = normalize(vec2(.42, -1.));
  vec2 o = vec2(-1.5, 3.2);
  float along = dot(p - o, dir), across = dot(p - o, vec2(-dir.y, dir.x));
  float w = .55 + along * .16;
  return exp(-across * across / (w * w)) * smoothstep(-1., 1.5, along) * exp(-along * .09);
}
`;

// ---------- the thread: a tube whose centreline is computed in the shader ----------
const THREAD_VERT = /* glsl */ `
${COMMON}
attribute float aU;      // 0 = far tail end, 1 = the far end of the stitched mark
attribute float aA;      // angle around the tube
uniform float uR;
varying float vU, vA, vWall, vVis, vHeat;
varying vec3 vN, vPos;

// on the wall: arc coordinate a in [-tail, len]; a < 0 is the free thread, a >= 0 runs back along the stitches
vec3 stitch(float u, float t, out float wallS, out float vis) {
  float len = drawn(t);
  float tail = ${TAIL.toFixed(1)} * (1. - easeOut((t - T_STITCHED - .15) / .7));
  float a = mix(-${TAIL.toFixed(1)}, uDZLen, u);
  vec3 tip = tipAt(t);
  wallS = -1.; vis = 1.;
  if (a < 0.) {
    if (-a > tail) return tip + TAIL_DIR * tail; // cut thread: collapses into the tip
    vec3 sway = vec3(sin(a * 1.3 + t * 2.) , cos(a * 1.7 + t * 1.6), 0.) * .05 * (-a);
    return tip + TAIL_DIR * (-a) + sway;
  }
  float s = len - min(a, len);
  vec3 p = dz(s);
  wallS = s; vis = p.z;
  return vec3(p.xy, .02);
}
vec3 centre(float u, float t, out float wallS, out float vis) {
  float w = ease((t - T_DIVE) / (T_HIT - T_DIVE));
  vec3 c = coil(u, t);
  vec3 s = stitch(u, t, wallS, vis);
  if (w < .999) { wallS = -1.; vis = 1.; } // stitches only exist once the thread is on the wall
  return mix(c, s, w);
}

void main() {
  float t = uTime, ws, vis, d0, d1, d2, d3;
  float e = .0015;
  vec3 c = centre(aU, t, ws, vis);
  vec3 c0 = centre(aU - e, t, d0, d1), c1 = centre(aU + e, t, d2, d3);
  vec3 T = c1 - c0;
  float tl = length(T);
  T = tl > 1e-5 ? T / tl : vec3(0., 1., 0.);
  vec3 up = abs(T.z) < .9 ? vec3(0., 0., 1.) : vec3(1., 0., 0.);
  vec3 N = normalize(cross(T, up)), B = cross(T, N);
  vec3 n = cos(aA) * N + sin(aA) * B;
  // grows out of the gathering fibres
  float grow = smoothstep(T_GATHER + .4, T_COIL + .6, t);
  float r = uR * smoothstep(0., .04, grow - aU * (1. - step(T_DIVE, t)) * .96);
  vec3 p = c + n * r;
  vU = aU; vA = aA; vWall = ws; vVis = vis;
  // heat: the tip glows from the hit, the fresh stitches cool behind it
  float len = drawn(t);
  float hot = smoothstep(T_HIT - .25, T_HIT, t) * (1. - smoothstep(T_STITCHED + .2, T_TITLE + .6, t));
  vHeat = ws >= 0. ? exp(-(len - ws) * 2.6) * hot : exp(-(-mix(-${TAIL.toFixed(1)}, uDZLen, aU)) * 3.) * hot;
  vN = normalize(normalMatrix * n);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vPos = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const THREAD_FRAG = /* glsl */ `
uniform float uTime;
const float T_GATHER = ${T.gather.toFixed(2)}, T_DIVE = ${T.dive.toFixed(2)}, T_STITCH = ${T.stitch.toFixed(2)}, T_TITLE = ${T.title.toFixed(2)};
varying float vU, vA, vWall, vVis, vHeat;
varying vec3 vN, vPos;
void main() {
  float t = uTime;
  if (vWall >= 0.) {
    if (vVis < .5) discard;                       // jumping behind the steel between strokes
    if (fract(vWall / .15) > .66) discard;        // running stitch: in, out, in
  }
  vec3 n = normalize(vN), v = normalize(-vPos);
  vec3 L = normalize(vec3(-.4, .7, .6));
  float diff = .45 + .62 * (dot(n, L) * .5 + .5);   // wrapped: cotton never goes black
  float ply = .82 + .18 * sin(vA * 3. + vU * 2400.);  // three plies twisting along the thread
  // rim light takes the room's colour: burgundy in the beam, cool steel on the wall, burgundy again for the title
  float steel = smoothstep(T_DIVE, T_DIVE + 1., t) * (1. - smoothstep(T_TITLE - .6, T_TITLE + .8, t));
  vec3 rimC = mix(vec3(.95, .38, .45), vec3(.75, .78, .85), steel);
  vec3 col = vec3(1., .953, .84) * ply * diff + pow(max(dot(reflect(-L, n), v), 0.), 18.) * .2
           + rimC * pow(1. - max(dot(n, v), 0.), 3.) * .3;
  // scene 2: a streak of light runs along the spinning thread
  float spin = smoothstep(T_GATHER + 1.2, T_GATHER + 2.2, t) * (1. - smoothstep(T_DIVE - .4, T_DIVE + .3, t));
  float g = fract((t - T_GATHER) * .42);
  col += vec3(1., .97, .9) * exp(-pow((vU - g) * 18., 2.)) * spin * 1.1;
  // heat: orange in the workshop beat (the only orange in the film), a cream glow once the stitching starts
  vec3 orange = mix(vec3(1., .38, .08), vec3(1., .92, .7), vHeat * vHeat) * 2.2;
  vec3 glow = vec3(1., .985, .93) * 1.6;
  vec3 hot = mix(orange, glow, smoothstep(T_STITCH - .2, T_STITCH + .9, t));
  col = mix(col, hot, clamp(vHeat * 1.2, 0., 1.));
  gl_FragColor = vec4(col, 1.);
}`;

// ---------- cotton fibres: soft curled wisps. Depth of field: near = big + blurred, far = small + sharp ----------
const FIBRE_VERT = /* glsl */ `
${COMMON}
attribute vec4 aSeed;   // x,y,z: home, w: random
uniform float uScale, uFocus;
varying float vAlpha, vBlur, vRot, vBend, vLight;
void main() {
  float t = uTime, r = aSeed.w;
  vec3 home = aSeed.xyz;
  // drift: slow fall + lazy curls, like cotton fluff in a sunbeam
  vec3 p = home + vec3(sin(t * (.14 + r * .16) + r * 40.) * .45 + t * .05, -t * (.04 + r * .04) + sin(t * .25 + r * 20.) * .25, cos(t * .2 + r * 13.) * .3);
  // gather onto the coil, staggered
  float k = ease((t - T_GATHER - r * 1.4) / 1.8);
  p = mix(p, coil(fract(r * 7.13), t), k);
  vAlpha = (1. - smoothstep(.7, 1., k)) * smoothstep(0., 1.2, t) * (1. - smoothstep(T_DIVE, T_HIT, t));
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  // focus sits deep in the room: the far fibres are crisp, the ones drifting past the lens melt into soft discs
  vBlur = clamp((uFocus - (-mv.z)) / 3.2, 0., 1.) + clamp((-mv.z - uFocus) / 6., 0., .35);
  vBlur = clamp(vBlur * (1. - k), 0., 1.);
  vRot = r * 6.283 + t * (.2 + r * .3);
  vBend = (hash(r * 91.) - .5) * .9;
  vLight = .16 + 1.25 * beamAt(p.xy);
  gl_PointSize = min(uScale * (.14 + .24 * hash(r * 17.)) * (1. + vBlur * 1.6) / -mv.z, 220.);
  gl_Position = projectionMatrix * mv;
}`;

const FIBRE_FRAG = /* glsl */ `
varying float vAlpha, vBlur, vRot, vBend, vLight;
void main() {
  vec2 q = gl_PointCoord - .5;
  float c = cos(vRot), s = sin(vRot);
  q = mat2(c, -s, s, c) * q;
  float d = abs(q.y - vBend * (q.x * q.x - .06));  // one curled fibre
  float w = mix(.011, .085, vBlur);
  float a = (1. - smoothstep(w * .25, w, d)) * smoothstep(.5, .12 + vBlur * .1, abs(q.x)); // fine, tapering ends
  a += exp(-dot(q, q) * mix(40., 14., vBlur)) * mix(.05, .1, vBlur); // a breath of fluff
  a *= vAlpha * mix(.95, .2, vBlur);
  if (a < .004) discard;
  gl_FragColor = vec4(vec3(1., .953, .84) * vLight, a);
}`;

// ---------- sparks: one point each; the sprite draws a motion streak along its screen velocity ----------
const SPARK_VERT = /* glsl */ `
${COMMON}
attribute vec4 aSpark;    // birth, life, speed, seed
uniform vec2 uRes;        // drawing buffer, px
uniform float uDpr;
varying vec2 vDir;
varying float vLen, vSize, vHeat, vAlpha, vGlint;
vec3 at(vec3 o, vec3 v, float s) { return o + v * s + vec3(0., -3.25, 0.) * s * s; }
void main() {
  float born = aSpark.x, life = aSpark.y, r = aSpark.w;
  float age = uTime - born;
  float alive = step(0., age) * step(age, life);
  float ta = clamp(age, 0., life);
  vec3 o = tipAt(born);
  // spray out of the wall toward the camera, mostly up and sideways, then gravity
  float th = hash(r * 3.1) * 6.283;
  vec3 v = normalize(vec3(cos(th), sin(th) * .8 + .45, (.25 + .75 * hash(r * 7.7)) * 1.2)) * aSpark.z;
  vec4 a = projectionMatrix * modelViewMatrix * vec4(at(o, v, ta), 1.);
  vec4 b = projectionMatrix * modelViewMatrix * vec4(at(o, v, max(ta - mix(.03, .05, hash(r)), 0.)), 1.);
  vec2 na = a.xy / a.w, nb = b.xy / b.w;
  vec2 d = (na - nb) * .5 * uRes;
  float len = length(d);
  float pad = 5. * uDpr;
  vSize = min(len + pad, 96. * uDpr);
  vDir = len > .001 ? d / len : vec2(1., 0.);
  vLen = min(len, vSize - pad) / vSize;
  vHeat = 1. - ta / life;
  vAlpha = alive * smoothstep(0., .02, age) * (1. - smoothstep(.6, 1., ta / life));
  vGlint = smoothstep(T_STITCH + .2, T_STITCH + .8, born); // stitching: tiny cream glints, not orange sparks
  gl_Position = vec4((na + nb) * .5, a.z / a.w, 1.);
  gl_PointSize = vSize * alive;
}`;

const SPARK_FRAG = /* glsl */ `
uniform float uDpr;
varying vec2 vDir;
varying float vLen, vSize, vHeat, vAlpha, vGlint;
void main() {
  vec2 q = vec2(gl_PointCoord.x - .5, .5 - gl_PointCoord.y);
  float along = dot(q, vDir), across = dot(q, vec2(-vDir.y, vDir.x));
  float da = max(abs(along) - vLen * .5, 0.);
  float dist = length(vec2(da, across)) * vSize;            // px from the streak's core
  float w = mix(.9, 1.6, vHeat) * uDpr * mix(1., .75, vGlint);
  float a = exp(-dist * dist / (w * w)) * vAlpha;
  a *= .55 + .45 * smoothstep(-.5, .5, along / max(vLen, .001)); // brighter head
  vec3 orange = mix(vec3(.9, .16, .02), mix(vec3(1., .55, .12), vec3(1., .95, .78), smoothstep(.55, 1., vHeat)), smoothstep(.0, .5, vHeat));
  vec3 col = mix(orange, vec3(1., .953, .84), vGlint);
  gl_FragColor = vec4(col * a * mix(1.8, 1.1, vGlint), 1.);
}`;

// ---------- backdrop: burgundy room + beam → dark brushed steel → burgundy flood for the title ----------
const WALL_VERT = /* glsl */ `varying vec3 vW; void main(){ vW = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vW,1.); }`;
const WALL_FRAG = /* glsl */ `
${COMMON}
varying vec3 vW;
float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float t = uTime;
  vec2 p = vW.xy;
  // scenes 1-2: nero room, deep wine walls, one burgundy-warm beam from top-left with cream dust in it
  float beam = beamAt(p);
  float glow = exp(-dot(p * vec2(.55, .8), p * vec2(.55, .8)) * .35);
  vec3 room = mix(NERO, WINE, glow * .85) + BURG * beam * .55 + CREAM * beam * beam * .05;
  // scene 2: the beam tightens into a spotlight on the spinning thread, and a thin anamorphic streak crosses it
  float spin = smoothstep(T_GATHER, T_GATHER + 1.4, t) * (1. - smoothstep(T_DIVE - .5, T_DIVE + .4, t));
  float sy = mix(1.5, -1.5, ease((t - T_GATHER - .6) / (T_DIVE - T_GATHER - .6)));
  float streak = exp(-pow((p.y - sy) * 22., 2.)) * exp(-abs(p.x) * .45) + exp(-pow((p.y - sy) * 5., 2.)) * exp(-abs(p.x) * 1.2) * .25;
  room += BURG * exp(-dot(p * vec2(1.3, .45), p * vec2(1.3, .45))) * .45 * spin + CREAM * streak * .32 * spin;
  // scenes 3-4: dark steel, brushed horizontally, scratches, a cold overhead sheen
  float brush = n2(vec2(p.x * 3., p.y * 220.)) * .6 + n2(vec2(p.x * .8, p.y * 60.)) * .4;
  float scratch = smoothstep(.985, 1., n2(vec2(p.x * 1.5 + p.y * 7., p.y * 1.5 - p.x * 9.)));
  vec3 steel = vec3(.07, .072, .078) * (.75 + .5 * brush) + scratch * .045;
  steel += vec3(.11, .11, .115) * exp(-pow(p.y - 1.1 - p.x * .15, 2.) * .6) * (.6 + .4 * brush);
  // the hot tip lights the steel: orange at the hit, cream once it stitches
  float hot = smoothstep(T_HIT - .2, T_HIT + .05, t) * (1. - smoothstep(T_STITCHED + .1, T_TITLE + .8, t));
  float flash = exp(-pow((t - T_HIT) * 5., 2.));
  vec3 tipC = mix(vec3(1., .45, .14), CREAM * .7, smoothstep(T_STITCH - .2, T_STITCH + .9, t));
  vec3 tip = tipAt(t);
  float d = length(p - tip.xy);
  steel += tipC * (exp(-d * d * 3.) * .5 * hot + exp(-d * d * .6) * flash * .6) * (.7 + .3 * brush);
  // scene 4: a burgundy key light warms the steel around the mark
  float key = smoothstep(T_STITCH - .4, T_STITCH + 1.6, t);
  steel += BURG * exp(-dot(p, p) * .16) * .32 * key;
  // scene 5: burgundy floods the wall (the stitches stay), one soft spotlight from above
  float flood = smoothstep(T_STITCHED - .2, T_TITLE + 1.4, t);
  vec3 title = mix(NERO, WINE, exp(-dot(p * vec2(.12, .2), p * vec2(.12, .2)))) + BURG * exp(-pow(p.y - 2.2, 2.) * .05 - p.x * p.x * .035) * .6;
  title *= .92 + .08 * brush;
  float k = smoothstep(T_DIVE - .3, T_HIT - .1, t);
  vec3 col = mix(mix(room, steel, k), title, flood);
  gl_FragColor = vec4(col, 1.);
}`;

/** The DZ mark as evenly spaced samples (x, y, on-wall flag). Jumps between strokes count 30% of their length. */
function markTexture() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const pts: { x: number; y: number; vis: number; s: number }[] = [];
  let s = 0;
  let last: { x: number; y: number } | null = null;
  // each "M" starts a stroke
  const strokes = DZ_PATHS.flatMap((d) => d.split(/(?=M)/));
  for (const d of strokes) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
    const L = path.getTotalLength();
    const first = path.getPointAtLength(0);
    if (last) {
      const j = Math.hypot(first.x - last.x, first.y - last.y);
      for (let i = 1; i < 12; i++) {
        const f = i / 12;
        pts.push({ x: last.x + (first.x - last.x) * f, y: last.y + (first.y - last.y) * f, vis: 0, s: s + j * 0.3 * f });
      }
      s += j * 0.3;
    }
    const n = Math.max(2, Math.ceil(L / 0.5));
    for (let i = 0; i <= n; i++) {
      const q = path.getPointAtLength((i / n) * L);
      pts.push({ x: q.x, y: q.y, vis: 1, s: s + (i / n) * L });
    }
    s += L;
    last = path.getPointAtLength(L);
  }
  // resample evenly by s
  const data = new Float32Array(DZ_N * 4);
  let j = 0;
  for (let i = 0; i < DZ_N; i++) {
    const target = (i / (DZ_N - 1)) * s;
    while (j < pts.length - 2 && pts[j + 1].s < target) j++;
    const a = pts[j];
    const b = pts[j + 1];
    const f = b.s > a.s ? Math.min(1, Math.max(0, (target - a.s) / (b.s - a.s))) : 0;
    data[i * 4] = (a.x + (b.x - a.x) * f - 50.65) * DZ_SCALE;
    data[i * 4 + 1] = -(a.y + (b.y - a.y) * f - 51.3) * DZ_SCALE;
    data[i * 4 + 2] = a.vis && b.vis ? 1 : 0;
  }
  const tex = new THREE.DataTexture(data, DZ_N, 1, THREE.RGBAFormat, THREE.FloatType);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return { tex, len: s * DZ_SCALE };
}

export async function createFilm({ dpr, state, lite }: { dpr: number; state: FilmState; lite: boolean }): Promise<() => Live> {
  return () => build(dpr, state, lite);
}

function build(dpr: number, state: FilmState, lite: boolean): Live {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x141211, 1);
  const mark = markTexture();
  const shared = { uTime: { value: 0 }, uDZ: { value: mark.tex }, uDZLen: { value: mark.len } };

  // wall
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 24),
    new THREE.ShaderMaterial({ uniforms: shared, vertexShader: WALL_VERT, fragmentShader: WALL_FRAG, depthWrite: false }),
  );
  wall.renderOrder = -2;

  // thread tube: SEG × RAD grid, positions computed in the shader
  const SEG = lite ? 700 : 1400;
  const RAD = 6;
  const aU = new Float32Array((SEG + 1) * (RAD + 1));
  const aA = new Float32Array((SEG + 1) * (RAD + 1));
  const idx: number[] = [];
  for (let i = 0; i <= SEG; i++)
    for (let k = 0; k <= RAD; k++) {
      aU[i * (RAD + 1) + k] = i / SEG;
      aA[i * (RAD + 1) + k] = (k / RAD) * Math.PI * 2;
      if (i < SEG && k < RAD) {
        const a = i * (RAD + 1) + k;
        const b = a + RAD + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(aU.length * 3), 3));
  tg.setAttribute("aU", new THREE.BufferAttribute(aU, 1));
  tg.setAttribute("aA", new THREE.BufferAttribute(aA, 1));
  tg.setIndex(idx);
  const thread = new THREE.Mesh(
    tg,
    new THREE.ShaderMaterial({ uniforms: { ...shared, uR: { value: 0.017 } }, vertexShader: THREAD_VERT, fragmentShader: THREAD_FRAG }),
  );
  thread.frustumCulled = false;

  // fibres
  const NF = lite ? 380 : 720;
  const seed = new Float32Array(NF * 4);
  for (let i = 0; i < NF; i++) {
    // a deep room: far fibres (z −3) sit in focus, near ones (z 4.5) drift right past the lens
    seed.set([(Math.random() - 0.5) * 11, (Math.random() - 0.5) * 8 + 0.4, Math.random() * 7.5 - 3, Math.random()], i * 4);
  }
  const fg = new THREE.BufferGeometry();
  fg.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NF * 3), 3));
  fg.setAttribute("aSeed", new THREE.BufferAttribute(seed, 4));
  const fu = { ...shared, uScale: { value: 900 }, uFocus: { value: 8 } };
  const fibres = new THREE.Points(
    fg,
    new THREE.ShaderMaterial({ uniforms: fu, vertexShader: FIBRE_VERT, fragmentShader: FIBRE_FRAG, transparent: true, depthWrite: false }),
  );
  fibres.frustumCulled = false;

  // sparks: a burst at the hit, then a stream off the tip while it stitches
  const NB = lite ? 220 : 520;
  const NS = lite ? 260 : 620;
  const sp = new Float32Array((NB + NS) * 4);
  for (let i = 0; i < NB; i++) {
    const b = T.hit + Math.pow(Math.random(), 2.2) * 1.3;
    sp.set([b, 0.45 + Math.random() * 0.9, 2.2 + Math.random() * 3.4, Math.random() * 100], i * 4);
  }
  for (let i = 0; i < NS; i++) {
    const b = T.hit + 1.2 + Math.random() * (T.stitched - T.hit - 1.1);
    sp.set([b, 0.3 + Math.random() * 0.6, 1.2 + Math.random() * 2.2, Math.random() * 100], (NB + i) * 4);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(new Float32Array((NB + NS) * 3), 3));
  sg.setAttribute("aSpark", new THREE.BufferAttribute(sp, 4));
  const su = { ...shared, uRes: { value: new THREE.Vector2(1, 1) }, uDpr: { value: dpr } };
  const sparks = new THREE.Points(
    sg,
    new THREE.ShaderMaterial({
      uniforms: su,
      vertexShader: SPARK_VERT,
      fragmentShader: SPARK_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  sparks.frustumCulled = false;

  const scene = new THREE.Scene().add(wall, thread, fibres, sparks);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  let base = 8;
  let px = 1;
  let drawnAt = NaN; // the clock value on screen: paused or ended, nothing is redrawn
  let last = 0;

  return {
    canvas: renderer.domElement,
    ready: renderer.compileAsync(scene, camera),
    resize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // the mark (~2.45 × 2.5 units) fills ~70% of the window's height when stitched, never more than ~63% of its width
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      base = Math.max(3.6 / (2 * tan), 3.9 / (2 * tan * camera.aspect));
      px = h;
      su.uRes.value.set(w * dpr, h * dpr);
      camera.updateProjectionMatrix();
      drawnAt = NaN;
    },
    frame(now) {
      const dt = last ? Math.min(now - last, 50) / 1000 : 0;
      last = now;
      if (state.playing) state.t = Math.min(state.end, state.t + dt);
      state.onTick?.();
      const t = state.t;
      if (t === drawnAt && !state.dirty) return;
      drawnAt = t;
      state.dirty = false;
      shared.uTime.value = t;
      // one continuous camera: a slow push through the fibres; it leans in on the spark hit (bottom-left of the mark,
      // brought toward the centre), eases back so the stitched mark sits big and dead centre, then pulls back for the title
      const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
      const hit = ease((t - T.dive) / (T.hit - T.dive)) * (1 - ease((t - T.stitch) / 2));
      const pull = ease((t - T.title + 0.3) / 3.4);
      const z = base * (1.2 - 0.2 * ease(t / T.dive) - 0.16 * hit + pull * 0.95);
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const lift = pull * 0.56 * z * tan; // the mark rises above the title
      const tx = DZ_START.x * 0.6 * hit;
      const ty = DZ_START.y * 0.6 * hit - lift;
      camera.position.set(tx + Math.sin(t * 0.21) * 0.12 - 0.15 * (1 - ease(t / T.hit)), ty + Math.cos(t * 0.17) * 0.07, z);
      camera.lookAt(tx, ty, 0);
      fu.uScale.value = px * dpr;
      fu.uFocus.value = z + 1.8;
      renderer.render(scene, camera);
    },
    dispose() {
      for (const m of [wall, thread, fibres, sparks]) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
      mark.tex.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
